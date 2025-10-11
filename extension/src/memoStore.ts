import { randomBytes, randomUUID as nodeRandomUUID } from 'crypto';

export interface MemoItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface MemoMemento {
  get<T>(key: string, defaultValue: T): T;
  update(key: string, value: unknown): Thenable<void>;
}

const STORAGE_KEY = 'memoPad.notes';

const defaultIdFactory = typeof nodeRandomUUID === 'function'
  ? () => nodeRandomUUID()
  : () => randomBytes(16).toString('hex');

function sanitizeText(text: string): string {
  return text.trim();
}

function isMemoShape(candidate: unknown): candidate is MemoItem {
  if (typeof candidate !== 'object' || candidate === null) {
    return false;
  }

  const memo = candidate as Partial<MemoItem>;
  return (
    typeof memo.id === 'string' &&
    typeof memo.text === 'string' &&
    typeof memo.createdAt === 'string'
  );
}

export class MemoStore {
  private memos: MemoItem[];

  constructor(
    private readonly memento: MemoMemento,
    private readonly idFactory: () => string = defaultIdFactory
  ) {
    const stored = this.memento.get<MemoItem[]>(STORAGE_KEY, []);
    this.memos = Array.isArray(stored) ? stored.filter(isMemoShape) : [];

    if (this.memos.length !== stored.length) {
      void this.memento.update(STORAGE_KEY, this.memos);
    }
  }

  getAll(): MemoItem[] {
    return [...this.memos];
  }

  async add(text: string): Promise<MemoItem> {
    const sanitized = sanitizeText(text);

    if (!sanitized) {
      throw new Error('メモの内容が空です');
    }

    const memo: MemoItem = {
      id: this.idFactory(),
      text: sanitized,
      createdAt: new Date().toISOString()
    };

    const next = [memo, ...this.memos];
    await this.save(next);
    return memo;
  }

  async update(id: string, text: string): Promise<MemoItem> {
    const sanitized = sanitizeText(text);

    if (!sanitized) {
      throw new Error('メモの内容が空です');
    }

    const index = this.memos.findIndex((memo) => memo.id === id);

    if (index === -1) {
      throw new Error('指定されたメモが見つかりません');
    }

    const updated: MemoItem = {
      ...this.memos[index],
      text: sanitized
    };

    const next = [...this.memos];
    next[index] = updated;
    await this.save(next);
    return updated;
  }

  async remove(id: string): Promise<void> {
    const next = this.memos.filter((memo) => memo.id !== id);

    if (next.length === this.memos.length) {
      throw new Error('指定されたメモが見つかりません');
    }

    await this.save(next);
  }

  private async save(next: MemoItem[]) {
    this.memos = next;
    await this.memento.update(STORAGE_KEY, this.memos);
  }
}

