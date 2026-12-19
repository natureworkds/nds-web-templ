import Components from 'unplugin-vue-components/vite';
import { TDesignResolver } from '@tdesign-vue-next/auto-import-resolver';

export function setupUnplugin() {
  return [
    Components({
      dts: 'src/typings/components.d.ts',
      resolvers: [
        TDesignResolver({
          library: 'vue-next'
        })
      ]
    })
  ];
}
