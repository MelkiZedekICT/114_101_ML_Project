import { expect, test } from '@playwright/test';

const ALL_ROUTES = ['/', '/techniques', '/paper', '/differences', '/comparison'] as const;

test.describe('Stereo 4-tab Colab platform verification', () => {
  test('home and all 4 workspace tabs load cleanly with Ctrl+K palette', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
    });

    for (const route of ALL_ROUTES) {
      const res = await page.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('banner').getByText('STEREO')).toBeVisible();
    }

    await page.goto('/');
    await expect(page.getByText('Yaswanth Melki Bolli')).toBeVisible();
    await expect(page.getByText('Thota Balavardhan Sai')).toBeVisible();
    await expect(page.getByText('ENGINE READY')).toHaveCount(0);

    // Verify 4 defaults (Random Forest + 3 Base Paper models) load automatically with zero uploads
    await page.goto('/techniques/');
    await expect(page.getByText('4 / 12 LOADED')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Run Self-Driving' })).toBeEnabled();

    await page.goto('/paper/');
    await expect(page.getByText('3 / 3 MODELS READY')).toBeVisible();
    await expect(page.getByText('BEST BASE PAPER MODEL')).toBeVisible();

    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByText('2. Base Paper Comparison').click();
    await expect(page).toHaveURL(/\/paper\/?$/);

    expect(errors).toEqual([]);
  });

  test('save colab link -> upload Colab JSON model -> run on Easy/Medium/Hard paths -> compare & export', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    await page.goto('/techniques/');

    // Save Colab notebook link
    await page
      .getByLabel('Google Colab Link')
      .fill('https://colab.research.google.com/drive/demo-stereo-notebook');
    await page.getByRole('button', { name: 'Save Link' }).click();
    await expect(page.getByRole('link', { name: 'Open Notebook' })).toBeVisible();

    // Upload a valid Colab Decision Tree JSON file for Easy/Medium/Hard autonomous driving
    const colabTreeJson = JSON.stringify({
      schema: 'stereo-colab-model-v1',
      techniqueId: 'decision_tree',
      name: 'Colab Decision Tree',
      dataset: 'arc4',
      featureMode: 'arc4',
      metrics: {
        accuracy: 0.996,
        macroF1: 0.991,
        balancedAccuracy: 0.992,
        confusionMatrix: [
          [2200, 3, 2, 0],
          [2, 820, 4, 0],
          [1, 3, 2093, 0],
          [0, 1, 0, 327],
        ],
        perClassF1: [0.998, 0.992, 0.997, 0.998],
        trainTimeMs: 180,
        predictTimeMs: 0.02,
      },
      artifact: {
        kind: 'tree',
        feature: [0, 1, -2, -2, -2],
        threshold: [0.92, 0.56, -2, -2, -2],
        left: [3, 4, -1, -1, -1],
        right: [1, 2, -1, -1, -1],
        value: [
          [1, 1, 1, 1],
          [1, 1, 1, 1],
          [10, 0, 0, 0],
          [0, 0, 10, 0],
          [0, 10, 0, 0],
        ],
      },
    });

    await page.locator('input[type="file"][accept=".json"]').setInputFiles({
      name: 'decision_tree.json',
      mimeType: 'application/json',
      buffer: Buffer.from(colabTreeJson, 'utf-8'),
    });

    await expect(page.getByText(/Imported 1 Colab model\(s\)/i)).toBeVisible();

    // Verify self-driving robot works on Easy, Medium, and Hard paths
    await page.getByRole('button', { name: 'Step' }).click();
    await page.getByRole('button', { name: 'Record Score' }).click();

    await page.getByRole('radio', { name: 'Medium Maze' }).click();
    await page.getByRole('button', { name: 'Step' }).click();

    await page.getByRole('radio', { name: 'Hard Maze' }).click();
    await page.getByRole('button', { name: 'Step' }).click();
    await page.getByRole('button', { name: 'Record Score' }).click();

    // Verify Full Comparison & CSV export
    await page.goto('/comparison/');
    await expect(page.getByRole('cell', { name: 'Colab Decision Tree' }).first()).toBeVisible();
    await expect(page.getByRole('cell', { name: '99.60%' })).toBeVisible();

    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Export Comparison CSV/i }).click(),
    ]);
    expect(csvDownload.suggestedFilename()).toBe('stereo-full-comparison.csv');

    expect(errors).toEqual([]);
  });

  test('Base Paper sub-tabs (1st, 2nd, 3rd models) upload and intercompare to declare best model', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    await page.goto('/paper/');
    await expect(page.getByRole('link', { name: 'Open Base Paper Colab' })).toHaveAttribute(
      'href',
      /colab\.research\.google\.com\/drive\/1FX2Afh9ti7Attqzf3JIpF1TxUwf-H93d/,
    );

    const makeStageJson = (id: string, name: string, acc: number, predMs: number, rows: number) =>
      JSON.stringify({
        schema: 'stereo-colab-model-v1',
        techniqueId: id,
        name,
        dataset: 'uci-24',
        featureMode: 'raw24',
        metrics: {
          accuracy: acc,
          macroF1: acc - 0.02,
          balancedAccuracy: acc - 0.01,
          predictTimeMs: predMs,
          reducedRows: rows,
          selectedFeatures: id === 'paper_m3_cnn_cfs' ? 7 : 24,
        },
      });

    // Switch across 1st Model, 2nd Model, 3rd Model sub-tabs and upload JSONs
    await page.getByRole('tab', { name: /1st Model/i }).click();
    await page
      .locator('input[type="file"]')
      .nth(1)
      .setInputFiles({
        name: 'm1.json',
        mimeType: 'application/json',
        buffer: Buffer.from(makeStageJson('paper_m1_knn', 'Stage 1 KNN', 0.8817, 6.88, 5456)),
      });

    await page.getByRole('tab', { name: /2nd Model/i }).click();
    await page
      .locator('input[type="file"]')
      .nth(1)
      .setInputFiles({
        name: 'm2.json',
        mimeType: 'application/json',
        buffer: Buffer.from(makeStageJson('paper_m2_cnn', 'Stage 2 CNN', 0.9052, 2.18, 952)),
      });

    await page.getByRole('tab', { name: /3rd Model/i }).click();
    await page
      .locator('input[type="file"]')
      .nth(1)
      .setInputFiles({
        name: 'm3.json',
        mimeType: 'application/json',
        buffer: Buffer.from(
          makeStageJson('paper_m3_cnn_cfs', 'Stage 3 CNN+CFS', 0.9257, 0.88, 952),
        ),
      });

    await page.getByRole('tab', { name: /Inter-Compare & Best Model/i }).click();
    await expect(page.getByText('BEST BASE PAPER MODEL')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Stage 3 CNN\+CFS/i })).toBeVisible();

    // Also verify single combined bundle upload (all 3 models in one JSON file)
    const oneBundle = JSON.stringify({
      models: {
        paper_m1_knn: JSON.parse(makeStageJson('paper_m1_knn', 'Bundle M1', 0.88, 6.5, 5456)),
        paper_m2_cnn: JSON.parse(makeStageJson('paper_m2_cnn', 'Bundle M2', 0.91, 2.0, 950)),
        paper_m3_cnn_cfs: JSON.parse(
          makeStageJson('paper_m3_cnn_cfs', 'Bundle M3 Winner', 0.94, 0.7, 940),
        ),
      },
    });
    await page.locator('input[type="file"][accept=".json"][multiple]').setInputFiles({
      name: 'stereo_models_bundle.json',
      mimeType: 'application/json',
      buffer: Buffer.from(oneBundle, 'utf-8'),
    });
    await expect(page.getByText(/Imported 3 Base Paper model\(s\)/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /Bundle M3 Winner/i })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
