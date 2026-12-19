import { z } from 'zod';
import { VoidOutputSchema, type NdsPluginContext } from '@nds/plugin-sdk';

declare const ctx: NdsPluginContext;

export async function runSdkTypeGuards() {
  // ✅ 正例 1：已注册动作成对推导输入与输出，严格类型匹配
  const res1 = await ctx.actions.dispatch('map.flyTo', { lng: 116.4, lat: 39.9, zoom: 12 });
  const duration: number = res1.duration;

  // ✅ 正例 2：未预注册动作通过 dispatchDynamic 强制传入 outputSchema，无返回值传入 VoidOutputSchema
  const res2 = await ctx.actions.dispatchDynamic('dynamic.action', {}, z.object({ count: z.number() }));
  const count: number = res2.count;
  await ctx.actions.dispatchDynamic('dynamic.void', {}, VoidOutputSchema);

  // ❌ 反例 1：入参类型错误编译失败
  // @ts-expect-error Type 'boolean' is not assignable to type '{ lng: number; lat: number; zoom?: number | undefined; }'
  await ctx.actions.dispatch('map.flyTo', false);

  // ❌ 反例 2：未在注册表声明的动作名称编译失败
  // @ts-expect-error Argument of type '"unregistered"' is not assignable to parameter of type '"map.flyTo"'
  await ctx.actions.dispatch('unregistered', {});

  // ❌ 反例 3：伪造返回类型编译失败（dispatch 返回类型由注册表严格推导）
  const res3 = await ctx.actions.dispatch('map.flyTo', { lng: 0, lat: 0 });
  // @ts-expect-error Property 'customField' does not exist on type '{ success: boolean; duration: number; }'
  const invalidField = res3.customField;

  // ❌ 反例 4：dispatchDynamic 缺少 outputSchema 编译失败（彻底杜绝无 Schema 的 unknown 裸调用）
  // @ts-expect-error Expected 3 arguments, but got 2
  await ctx.actions.dispatchDynamic('dynamic.action', {});

  return { duration, count, invalidField };
}
