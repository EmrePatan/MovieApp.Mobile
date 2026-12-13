import { shareImageOnWeb, shareTextOnWeb } from '@/features/daily-guess/share-image-web';

type Globals = Record<string, unknown>;
const g = globalThis as unknown as Globals;
const saved: Globals = {};

function stub(name: string, value: unknown) {
  if (!(name in saved)) saved[name] = g[name];
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

function stubFetchBlob() {
  stub('fetch', jest.fn().mockResolvedValue({ blob: async () => new Blob(['png'], { type: 'image/png' }) }));
}

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
});

describe('shareImageOnWeb', () => {
  it('shares the picture as a file when the browser can', async () => {
    stubFetchBlob();
    const share = jest.fn().mockResolvedValue(undefined);
    stub('navigator', { canShare: () => true, share });

    await expect(shareImageOnWeb('data:image/png;base64,AA', 'hi')).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ text: 'hi', files: expect.any(Array) }));
  });

  it('downloads the picture when file sharing is not supported', async () => {
    stubFetchBlob();
    stub('navigator', {});
    const click = jest.fn();
    const link = { click, remove: jest.fn(), href: '', download: '' };
    stub('document', { createElement: () => link, body: { appendChild: jest.fn() } });
    stub('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: jest.fn() });

    await expect(shareImageOnWeb('data:image/png;base64,AA', 'hi')).resolves.toBe('downloaded');
    expect(click).toHaveBeenCalled();
    expect(link.download).toBe('movie-cave-daily.png');
  });
});

describe('shareTextOnWeb', () => {
  it('copies to the clipboard when there is no share dialog', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    stub('navigator', { clipboard: { writeText } });

    await shareTextOnWeb('result');
    expect(writeText).toHaveBeenCalledWith('result');
  });
});
