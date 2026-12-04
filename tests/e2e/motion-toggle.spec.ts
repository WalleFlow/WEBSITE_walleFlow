import { expect, test } from '@playwright/test';
import common from '../../src/messages/en/common.json' with { type: 'json' };

/*
 * Pause control of the looping scenes (D-187, WCAG 2.2.2): one next to the hero scene, one in the
 * footer; both drive <html data-motion="paused"> and every [data-scene] follows it (motion.css).
 */
test('the pause control stops and resumes the looping scenes', async ({ page }) => {
  await page.goto('/');
  const sheet = page.locator('.ps-sheet');
  await expect(sheet).toHaveCSS('animation-play-state', 'running');

  const pause = page.getByRole('button', { name: common.motion.pause });
  await expect(pause).toHaveCount(2);
  // Keyboard, so the consent banner can never sit between the pointer and the button.
  await pause.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
  await expect(sheet).toHaveCSS('animation-play-state', 'paused');

  // Both instances (hero and footer) now offer to resume. The hero one is used so the scene stays
  // on screen: off screen it is paused anyway (SceneObserver).
  const play = page.getByRole('button', { name: common.motion.play });
  await expect(play).toHaveCount(2);
  await play.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'paused');
  await expect(sheet).toHaveCSS('animation-play-state', 'running');
});

test('with reduced motion the pause control is hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: common.motion.pause })).toHaveCount(0);
});
