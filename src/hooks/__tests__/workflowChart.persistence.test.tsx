import React from 'react';
import { act, cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useValidatedConfig } from '../useValidatedConfig';
import { useConfigSanitization } from '../useConfigSanitization';
import { useConfigExport } from '../useConfigExport';
import { ConfigurationSchema } from '@/schemas/configSchema';
import { pickDraftState } from '@/utils/draftStorage';
import { configReducer } from '@/contexts/ConfigContext';
import ConfigJson from '@/pages/ConfigJson';
import rawFixture from '@/__fixtures__/config_workflow_execution.json';

const config: any = {
  ...rawFixture,
  sources: [],
  isDirty: true, lastLoadedSource: null, lastExported: null, lastLoaded: null,
  workflows: [{ serviceId: 'sample', serviceProvider: 'provider', charts: [{ title: 'Mean', x: 'date', sources: [{ type: 'externalURL', format: 'csv' }], traces: [{ y: 'mean', filter: { exclude: { values: [0] } } }] }] },
    { serviceId: 'disabled', serviceProvider: 'provider', charts: [] },
    { serviceId: 'automatic', serviceProvider: 'provider' }],
};
vi.mock('@/contexts/ConfigContext', async importOriginal => {
  const actual = await importOriginal<typeof import('@/contexts/ConfigContext')>();
  return { ...actual, useConfig: () => ({ config, dispatch: vi.fn() }) };
});
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('retains chart settings and missing versus empty charts through normalization, editable JSON and draft restore', () => {
  const validated = renderHook(useValidatedConfig).result.current.config;
  expect(validated.workflows).toEqual(config.workflows);
  const editable = renderHook(() => useConfigSanitization(validated)).result.current.configJson;
  const parsed = ConfigurationSchema.parse(JSON.parse(editable));
  expect(parsed.workflows).toEqual(config.workflows);
  const draft = pickDraftState(config);
  const restored = configReducer(config, { type: 'RESTORE_DRAFT', payload: JSON.parse(JSON.stringify(draft)) });
  expect(restored.workflows).toEqual(config.workflows);
});

it('includes workflow charts in downloaded JSON and /config.json', async () => {
  let blob: Blob | undefined;
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL(value: Blob) { blob = value; return 'blob:config'; }
    static revokeObjectURL() {}
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const hook = renderHook(useConfigExport);
  act(() => hook.result.current.exportConfig());
  if (!blob) throw new Error('No configuration download was created');
  const downloadBlob = blob;
  const downloaded = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(downloadBlob);
  });
  expect(ConfigurationSchema.parse(JSON.parse(downloaded)).workflows).toEqual(config.workflows);
  const view = render(<ConfigJson />);
  expect(JSON.parse(view.container.textContent || '{}').workflows).toEqual(config.workflows);
});
