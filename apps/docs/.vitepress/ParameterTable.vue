<script setup lang="ts">
import { computed } from 'vue'
import {
  batteryContainerParameters,
  compactSubstationParameters,
  dcChargerParameters,
  factoryParameters,
  fenceParameters,
  guardhouseParameters,
  officeParameters,
  parkingCanopyParameters,
  roadParameters,
  treeParameters,
  warehouseParameters,
  solarArrayParameters,
  solarCombinerParameters,
  solarInverterParameters,
  solarPanelParameters,
  storageConverterParameters,
  type Parameter,
} from '../../../packages/core/src/index'

const schemas = {
  factory: factoryParameters,
  office: officeParameters,
  warehouse: warehouseParameters,
  guardhouse: guardhouseParameters,
  'parking-canopy': parkingCanopyParameters,
  road: roadParameters,
  fence: fenceParameters,
  tree: treeParameters,
  'solar-panel': solarPanelParameters,
  'solar-array': solarArrayParameters,
  'solar-inverter': solarInverterParameters,
  'solar-combiner': solarCombinerParameters,
  'compact-substation': compactSubstationParameters,
  'battery-container': batteryContainerParameters,
  'storage-converter': storageConverterParameters,
  'dc-charger': dcChargerParameters,
}
const props = defineProps<{ model: keyof typeof schemas }>()
const parameters = computed(() => Object.entries(schemas[props.model]))

function formatRange(field: Parameter) {
  if (field.kind === 'number')
    return [field.min, field.max].join('–') + (field.unit ? ' ' + field.unit : '')
  if (field.kind === 'select') return field.options.join(', ')
  if (field.kind === 'boolean') return 'true, false'
  return '#RRGGBB'
}
</script>

<template>
  <table>
    <thead>
      <tr>
        <th>Parameter</th>
        <th>Default</th>
        <th>Range</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="[key, field] in parameters" :key="key">
        <td>
          <code>{{ key }}</code>
        </td>
        <td>
          <code>{{ String(field.default) }}</code>
        </td>
        <td>{{ formatRange(field) }}</td>
        <td>{{ field.description }}</td>
      </tr>
    </tbody>
  </table>
</template>
