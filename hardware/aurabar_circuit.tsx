// @ts-nocheck
import React from "react";

// control pod pcb for aurabar (rp2040-zero, 0.96 oled, ec11, 3x macro keys)
export default function AuraBarCircuit() {
  return (
    <board width="88mm" height="46mm" autorouter="latest">
      <hole pcbX="-39mm" pcbY="18mm" diameter="2.8mm" />
      <hole pcbX="39mm" pcbY="18mm" diameter="2.8mm" />
      <hole pcbX="-39mm" pcbY="-18mm" diameter="2.8mm" />
      <hole pcbX="39mm" pcbY="-18mm" diameter="2.8mm" />

      <pinheader name="MCU_L" pinCount={9} pitch="2.54mm" pcbX="-31mm" pcbY="7mm" pcbRotation="90deg" schX="-14" schY="0" />
      <pinheader name="MCU_R" pinCount={9} pitch="2.54mm" pcbX="-16mm" pcbY="7mm" pcbRotation="90deg" schX="-4" schY="0" />

      <pinheader name="OLED" pinCount={4} pitch="2.54mm" pcbX="12mm" pcbY="14mm" schX="10" schY="12" schFacingDirection="up" />

      <pinheader name="ENC" pinCount={5} pitch="2.54mm" pcbX="-30mm" pcbY="-14mm" schX="-12" schY="-14" />
      <pinheader name="SW1" pinCount={2} pitch="2.54mm" pcbX="-6mm" pcbY="-14mm" schX="4" schY="-14" />
      <pinheader name="SW2" pinCount={2} pitch="2.54mm" pcbX="13mm" pcbY="-14mm" schX="14" schY="-14" />
      <pinheader name="SW3" pinCount={2} pitch="2.54mm" pcbX="32mm" pcbY="-14mm" schX="24" schY="-14" />

      <capacitor name="C1" capacitance="100nF" footprint="0805" pcbX="-6mm" pcbY="14mm" schX="6" schY="6" />
      <resistor name="R1" resistance="1k" footprint="0805" pcbX="-6mm" pcbY="6mm" schX="-8" schY="-4" />
      <led name="D1" color="green" footprint="0805" pcbX="-6mm" pcbY="-1mm" schX="-4" schY="-4" />

      <trace from=".MCU_R > .pin2" to=".OLED > .pin1" />
      <trace from=".MCU_R > .pin3" to=".OLED > .pin2" />
      <trace from=".MCU_R > .pin3" to=".C1 > .pin1" />
      <trace from=".MCU_R > .pin2" to=".C1 > .pin2" />
      <trace from=".MCU_R > .pin3" to=".R1 > .pin1" />
      <trace from=".R1 > .pin2" to=".D1 > .anode" />
      <trace from=".D1 > .cathode" to=".MCU_R > .pin2" />
      <trace from=".MCU_R > .pin2" to=".ENC > .pin2" />
      <trace from=".MCU_R > .pin2" to=".ENC > .pin5" />
      <trace from=".MCU_R > .pin2" to=".SW1 > .pin2" />
      <trace from=".MCU_R > .pin2" to=".SW2 > .pin2" />
      <trace from=".MCU_R > .pin2" to=".SW3 > .pin2" />

      <trace from=".MCU_L > .pin1" to=".OLED > .pin4" />
      <trace from=".MCU_L > .pin2" to=".OLED > .pin3" />
      <trace from=".MCU_L > .pin3" to=".ENC > .pin1" />
      <trace from=".MCU_L > .pin4" to=".ENC > .pin3" />
      <trace from=".MCU_L > .pin5" to=".ENC > .pin4" />
      <trace from=".MCU_L > .pin6" to=".SW1 > .pin1" />
      <trace from=".MCU_L > .pin7" to=".SW2 > .pin1" />
      <trace from=".MCU_L > .pin8" to=".SW3 > .pin1" />
    </board>
  );
}