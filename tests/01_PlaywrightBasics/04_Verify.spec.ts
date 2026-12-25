import{test, expect} from '@playwright/test'

test('Verify first Playewright test', async({page})=>{

    await page.goto('https://google.com');
});