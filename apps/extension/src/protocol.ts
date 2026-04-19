// ─────────────────────────────────────────────────────────────────────────────
// Protocol re-export — keeps the extension source in sync with the shared pkg
// ─────────────────────────────────────────────────────────────────────────────
export type {
  C2SMessage,
  S2CMessage,
  ChatMsg,
  ModelInfo,
  EditorContext,
  ClaudeSessionInfo,
  DiffFile,
  GitStatusFile,
} from '../../../packages/protocol/src/index';
