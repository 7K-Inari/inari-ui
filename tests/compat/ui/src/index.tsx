import {
  CatalogCardBlueprint,
  ClusterTabBlueprint,
  createExtension,
  FormWidgetBlueprint,
  InstanceActionBlueprint,
  NavItemBlueprint,
  PageBlueprint,
  UI_HOST_API_V1,
  UI_PLUGIN_SDK_RANGE,
} from '@7k-inari/ui-plugin-sdk';
import { Slot } from './slot';

export default createExtension({
  manifest: {
    name: 'contract-fixture',
    version: '0.1.0',
    kind: 'ui',
    title: 'Contract fixture',
    contracts: {
      ui: { hostApi: UI_HOST_API_V1, sdk: UI_PLUGIN_SDK_RANGE },
    },
  },
  slots: [
    NavItemBlueprint({ name: 'contract-nav', title: 'Contract', path: 'contract' }),
    CatalogCardBlueprint({ name: 'contract-card', component: () => <Slot name="contract-card" /> }),
    ClusterTabBlueprint({ name: 'contract-tab', title: 'Contract', component: () => <Slot name="contract-tab" /> }),
    InstanceActionBlueprint({ name: 'contract-action', label: 'Contract action', run: () => {} }),
    FormWidgetBlueprint({ name: 'contract-picker', component: () => <Slot name="contract-picker" /> }),
    PageBlueprint({ name: 'contract-page', path: 'contract', component: () => <Slot name="contract-page" /> }),
  ],
});
