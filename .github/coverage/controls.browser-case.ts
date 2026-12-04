import { test, expect } from '../.github/coverage/browser-fixture.mjs';

test('an invalid chamber recovers, pointer lock fallback still permits sprint, reverse and strafe', async ({page})=>{
  await page.addInitScript(()=>{
    HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new DOMException('Unavailable','NotAllowedError'));
  });
  await page.goto('/app.html?testMode=1&chamber=99');
  await page.getByRole('button',{name:'Begin Test Chamber'}).click();
  await expect(page.locator('.system-message')).toContainText('Pointer lock unavailable');
  const player=()=>page.evaluate(()=>window.portalCloneTest!.snapshot().player);
  expect(await page.evaluate(()=>window.portalCloneTest!.snapshot().chamber)).toBe(1);
  await page.setViewportSize({width:960,height:640});
  await expect(page.locator('canvas')).toHaveCSS('width','960px');
  const before=await player();
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyS');
  try {
    await expect.poll(async()=>(await player()).z).toBeLessThan(before.z-0.2);
  } finally {
    await page.keyboard.up('KeyS');
    await page.keyboard.up('ShiftLeft');
  }
  const x=(await player()).x;
  await page.keyboard.down('KeyA');
  try {
    await expect.poll(async()=>(await player()).x).toBeGreaterThan(x+0.2);
  } finally {
    await page.keyboard.up('KeyA');
  }
  await page.getByRole('button',{name:'Reset'}).click();
  await expect(page.locator('.system-message')).toContainText('Test chamber 01');
});

test('the carry key is safe in a chamber without a reachable cube',async({page})=>{
  await page.addInitScript(()=>{
    HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new DOMException('Unavailable','NotAllowedError'));
  });
  await page.goto('/app.html?testMode=1&chamber=2');
  await page.getByRole('button',{name:'Begin Test Chamber'}).click();
  await page.keyboard.press('KeyE');
  expect(await page.evaluate(()=>window.portalCloneTest!.snapshot().carriedCube)).toBe(false);
});
