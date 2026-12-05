using System;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Windows.Media.Control;
using Windows.Storage.Streams;

namespace AuraBar.MediaBridge
{
    public class Program
    {
        [DllImport("user32.dll", SetLastError = true)]
        private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

        private const byte VK_MEDIA_NEXT_TRACK = 0xB0;
        private const byte VK_MEDIA_PREV_TRACK = 0xB1;
        private const byte VK_MEDIA_PLAY_PAUSE = 0xB3;
        private const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
        private const uint KEYEVENTF_KEYUP = 0x0002;

        private static void SendMediaKey(byte vk)
        {
            keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY, UIntPtr.Zero);
            keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP, UIntPtr.Zero);
        }

        private static GlobalSystemMediaTransportControlsSessionManager? _manager;
        private static GlobalSystemMediaTransportControlsSession? _activeSession;
        private static readonly object _syncLock = new();
        private static string _lastEmittedJson = string.Empty;

        public static async Task Main(string[] args)
        {
            Console.OutputEncoding = System.Text.Encoding.UTF8;

            try
            {
                _manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
            }
            catch (Exception ex)
            {
                EmitError(ex.Message);
                return;
            }

            _manager.SessionsChanged += (_, _) => RefreshActiveSession();
            _manager.CurrentSessionChanged += (_, _) => RefreshActiveSession();

            RefreshActiveSession();

            var pollCts = new CancellationTokenSource();
            _ = Task.Run(() => PeriodicTimelineWorker(pollCts.Token));

            string? line;
            while ((line = await Console.In.ReadLineAsync()) != null)
            {
                line = line.Trim();
                if (string.IsNullOrEmpty(line)) continue;

                if (line.Equals("exit", StringComparison.OrdinalIgnoreCase))
                {
                    break;
                }

                await HandleCommandAsync(line);
            }

            pollCts.Cancel();
        }

        private static void RefreshActiveSession()
        {
            lock (_syncLock)
            {
                if (_manager == null) return;

                var sessions = _manager.GetSessions();
                GlobalSystemMediaTransportControlsSession? selected = null;

                // Priority 1: Whichever session is actively Playing right now (Brave/YT Music, Spotify, Edge, etc.)
                foreach (var session in sessions)
                {
                    try
                    {
                        var playback = session.GetPlaybackInfo();
                        if (playback?.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing)
                        {
                            selected = session;
                            break;
                        }
                    }
                    catch { }
                }

                // Priority 2: Windows current session, then first available
                selected ??= _manager.GetCurrentSession();
                selected ??= sessions.FirstOrDefault();

                if (_activeSession?.SourceAppUserModelId != selected?.SourceAppUserModelId)
                {
                    if (_activeSession != null)
                    {
                        _activeSession.MediaPropertiesChanged -= OnMediaPropertiesChanged;
                        _activeSession.PlaybackInfoChanged -= OnPlaybackInfoChanged;
                        _activeSession.TimelinePropertiesChanged -= OnTimelinePropertiesChanged;
                    }

                    _activeSession = selected;

                    if (_activeSession != null)
                    {
                        _activeSession.MediaPropertiesChanged += OnMediaPropertiesChanged;
                        _activeSession.PlaybackInfoChanged += OnPlaybackInfoChanged;
                        _activeSession.TimelinePropertiesChanged += OnTimelinePropertiesChanged;
                    }
                }
            }

            _ = EmitCurrentSnapshotAsync();
        }

        private static void OnMediaPropertiesChanged(GlobalSystemMediaTransportControlsSession sender, MediaPropertiesChangedEventArgs args)
        {
            _ = EmitCurrentSnapshotAsync();
        }

        private static void OnPlaybackInfoChanged(GlobalSystemMediaTransportControlsSession sender, PlaybackInfoChangedEventArgs args)
        {
            RefreshActiveSession();
        }

        private static void OnTimelinePropertiesChanged(GlobalSystemMediaTransportControlsSession sender, TimelinePropertiesChangedEventArgs args)
        {
            _ = EmitCurrentSnapshotAsync();
        }

        private static async Task PeriodicTimelineWorker(CancellationToken token)
        {
            while (!token.IsCancellationRequested)
            {
                try
                {
                    await Task.Delay(1000, token);
                    RefreshActiveSession();
                }
                catch (TaskCanceledException) { break; }
                catch { }
            }
        }

        private static async Task EmitCurrentSnapshotAsync()
        {
            GlobalSystemMediaTransportControlsSession? session;
            lock (_syncLock)
            {
                session = _activeSession;
            }

            if (session == null)
            {
                EmitJson(new
                {
                    title = "",
                    artist = "",
                    album = "",
                    isPlaying = false,
                    position = 0,
                    duration = 0,
                    appId = "",
                    source = "none",
                    thumbnailBase64 = ""
                });
                return;
            }

            try
            {
                var mediaProps = await session.TryGetMediaPropertiesAsync();
                var playbackInfo = session.GetPlaybackInfo();
                var timeline = session.GetTimelineProperties();

                bool isPlaying = playbackInfo?.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
                int positionSec = 0;
                int durationSec = 0;

                if (timeline != null)
                {
                    durationSec = (int)Math.Max(0, timeline.EndTime.TotalSeconds);
                    var currentPos = timeline.Position;

                    if (isPlaying && timeline.LastUpdatedTime != default)
                    {
                        var elapsed = DateTimeOffset.UtcNow - timeline.LastUpdatedTime;
                        currentPos += elapsed;
                    }

                    positionSec = (int)Math.Max(0, currentPos.TotalSeconds);
                    if (durationSec > 0 && positionSec > durationSec)
                    {
                        positionSec = durationSec;
                    }
                }

                string thumbBase64 = string.Empty;
                if (mediaProps?.Thumbnail != null)
                {
                    try
                    {
                        using var stream = await mediaProps.Thumbnail.OpenReadAsync();
                        using var netStream = stream.AsStreamForRead();
                        using var memStream = new MemoryStream();
                        await netStream.CopyToAsync(memStream);
                        thumbBase64 = "data:image/jpeg;base64," + Convert.ToBase64String(memStream.ToArray());
                    }
                    catch { }
                }

                string appId = session.SourceAppUserModelId ?? "";
                string source = "other";
                if (appId.Contains("Spotify", StringComparison.OrdinalIgnoreCase))
                {
                    source = "spotify";
                }
                else if (appId.Contains("Brave", StringComparison.OrdinalIgnoreCase) ||
                         appId.Contains("Chrome", StringComparison.OrdinalIgnoreCase) ||
                         appId.Contains("msedge", StringComparison.OrdinalIgnoreCase) ||
                         appId.Contains("Edge", StringComparison.OrdinalIgnoreCase) ||
                         appId.Contains("Firefox", StringComparison.OrdinalIgnoreCase))
                {
                    source = "ytmusic";
                }

                EmitJson(new
                {
                    title = mediaProps?.Title ?? "",
                    artist = mediaProps?.Artist ?? "",
                    album = mediaProps?.AlbumTitle ?? "",
                    isPlaying = isPlaying,
                    position = positionSec,
                    duration = durationSec,
                    appId = appId,
                    source = source,
                    thumbnailBase64 = thumbBase64
                });
            }
            catch (Exception ex)
            {
                EmitError(ex.Message);
            }
        }

        private static async Task HandleCommandAsync(string command)
        {
            GlobalSystemMediaTransportControlsSession? session;
            lock (_syncLock)
            {
                session = _activeSession;
            }

            try
            {
                if (command.Equals("toggle", StringComparison.OrdinalIgnoreCase) ||
                    command.Equals("play", StringComparison.OrdinalIgnoreCase) ||
                    command.Equals("pause", StringComparison.OrdinalIgnoreCase))
                {
                    bool executed = false;
                    if (session != null)
                    {
                        executed = await session.TryTogglePlayPauseAsync();
                    }
                    if (!executed)
                    {
                        SendMediaKey(VK_MEDIA_PLAY_PAUSE);
                    }
                }
                else if (command.Equals("next", StringComparison.OrdinalIgnoreCase))
                {
                    bool executed = false;
                    if (session != null)
                    {
                        executed = await session.TrySkipNextAsync();
                    }
                    if (!executed)
                    {
                        SendMediaKey(VK_MEDIA_NEXT_TRACK);
                    }
                }
                else if (command.Equals("prev", StringComparison.OrdinalIgnoreCase))
                {
                    bool executed = false;
                    if (session != null)
                    {
                        executed = await session.TrySkipPreviousAsync();
                    }
                    if (!executed)
                    {
                        SendMediaKey(VK_MEDIA_PREV_TRACK);
                    }
                }
                else if (command.StartsWith("seek:", StringComparison.OrdinalIgnoreCase))
                {
                    var param = command.Substring(5).Trim();
                    if (double.TryParse(param, NumberStyles.Any, CultureInfo.InvariantCulture, out double sec))
                    {
                        if (session != null)
                        {
                            long ticks = (long)(sec * 10_000_000.0);
                            await session.TryChangePlaybackPositionAsync(ticks);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                EmitError(ex.Message);
            }

            await Task.Delay(80);
            RefreshActiveSession();
        }

        private static void EmitJson(object data)
        {
            string json = JsonSerializer.Serialize(data);
            if (json == _lastEmittedJson) return;

            _lastEmittedJson = json;
            Console.WriteLine(json);
            Console.Out.Flush();
        }

        private static void EmitError(string message)
        {
            Console.Error.WriteLine(message);
            Console.Error.Flush();
        }
    }
}