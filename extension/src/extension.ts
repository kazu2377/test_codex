import * as vscode from 'vscode';
import { MemoItem, MemoStore } from './memoStore';

export function activate(context: vscode.ExtensionContext) {
  const provider = new MemoPadViewProvider(context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(MemoPadViewProvider.viewType, provider),
    vscode.commands.registerCommand('memoPad.focusView', () => {
      return vscode.commands.executeCommand('workbench.view.extension.memoPad');
    })
  );
}

export function deactivate() {
  // noop
}

class MemoPadViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'memoPad.view';
  private readonly store: MemoStore;
  private view?: vscode.WebviewView;

  constructor(private readonly context: vscode.ExtensionContext) {
    this.store = new MemoStore(context.globalState);
  }

  resolveWebviewView(webviewView: vscode.WebviewView) {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')]
    };

    webviewView.webview.html = this.buildHtml(webviewView.webview);

    webviewView.webview.onDidReceiveMessage((message: WebviewInMessage) => {
      void this.handleMessage(message);
    });
  }

  private async handleMessage(message: WebviewInMessage) {
    try {
      switch (message.type) {
        case 'ready': {
          this.syncMemos();
          break;
        }
        case 'addMemo': {
          await this.store.add(message.text ?? '');
          this.syncMemos();
          break;
        }
        case 'updateMemo': {
          if (!message.id) {
            throw new Error('メモ ID が指定されていません');
          }
          await this.store.update(message.id, message.text ?? '');
          this.syncMemos();
          break;
        }
        case 'deleteMemo': {
          if (!message.id) {
            throw new Error('メモ ID が指定されていません');
          }
          await this.store.remove(message.id);
          this.syncMemos();
          break;
        }
        default:
          assertNever(message);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      void vscode.window.showErrorMessage(`Memo Pad: ${detail}`);
    }
  }

  private syncMemos() {
    if (!this.view) {
      return;
    }

    const payload: WebviewOutMessage = {
      type: 'sync',
      memos: this.store.getAll()
    };

    this.view.webview.postMessage(payload);
  }

  private buildHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'main.js'));
    const stylesUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'styles.css'));
    const nonce = getNonce();

    const csp = [
      `default-src 'none'`,
      `style-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} https:`,
      `script-src 'nonce-${nonce}'`
    ].join('; ');

    return /* html */ `<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="${stylesUri}" />
    <title>Memo Pad</title>
  </head>
  <body>
    <header class="mp-header">
      <h2 class="mp-heading">Memo Pad</h2>
      <p class="mp-subtext">ちょっとしたメモをすぐに書き留めましょう。</p>
    </header>
    <main>
      <form id="memo-form" class="mp-form">
        <textarea
          id="memo-input"
          class="mp-input"
          rows="3"
          placeholder="メモ内容を入力 (Shift+Enter で改行)"
        ></textarea>
        <div class="mp-form-actions">
          <span id="memo-error" class="mp-error" aria-live="polite"></span>
          <button type="submit" class="mp-add-button">追加</button>
        </div>
      </form>
      <section>
        <p id="memo-empty" class="mp-empty">まだメモはありません。最初のメモを追加しましょう。</p>
        <ul id="memo-list" class="mp-list" aria-live="polite"></ul>
      </section>
    </main>
    <template id="memo-template">
      <li class="mp-item">
        <div class="mp-item-body">
          <pre class="mp-item-text"></pre>
          <time class="mp-item-meta"></time>
        </div>
        <div class="mp-item-actions">
          <button type="button" class="mp-icon-button" data-action="edit" title="編集">Edit</button>
          <button type="button" class="mp-icon-button" data-action="delete" title="削除">Del</button>
        </div>
      </li>
    </template>
    <script type="module" nonce="${nonce}" src="${scriptUri}"></script>
  </body>
</html>`;
  }
}

type WebviewInMessage =
  | { type: 'ready' }
  | { type: 'addMemo'; text: string }
  | { type: 'updateMemo'; id: string; text: string }
  | { type: 'deleteMemo'; id: string };

type WebviewOutMessage = { type: 'sync'; memos: MemoItem[] };

function assertNever(value: never): never {
  throw new Error(`未対応のメッセージです: ${JSON.stringify(value)}`);
}

function getNonce(): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let value = '';
  for (let i = 0; i < 16; i += 1) {
    value += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return value;
}
