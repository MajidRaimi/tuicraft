import { Component, type ReactNode, useCallback, useLayoutEffect, useRef } from "react";
import type { ThemeTokens } from "../../themes/types.ts";
import type { LeafBlock } from "../types.ts";
import { resolveBlockPath } from "./custom-bundle.ts";
import { describeError, useCustomBlock } from "./custom-loader.ts";

interface FailureProps {
  file: string;
  message: string;
  tokens: ThemeTokens;
}

function CustomFailure({ file, message, tokens }: FailureProps) {
  return (
    <box flexDirection="column" border={["left"]} borderColor={tokens.danger} paddingLeft={1}>
      <text fg={tokens.danger}>
        <strong>✕ custom block failed</strong>
      </text>
      <text fg={tokens.textMuted}>{file}</text>
      <text fg={tokens.danger}>{message}</text>
    </box>
  );
}

interface BoundaryProps {
  file: string;
  tokens: ThemeTokens;
  children: ReactNode;
}

interface BoundaryState {
  message: string | undefined;
}

class CustomBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { message: undefined };

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { message: describeError(error) };
  }

  override render(): ReactNode {
    const { file, tokens, children } = this.props;
    return this.state.message === undefined ? (
      children
    ) : (
      <CustomFailure file={file} message={this.state.message} tokens={tokens} />
    );
  }
}

const NO_PROPS: Record<string, unknown> = Object.freeze({});

function useStableSend(send: (text: string) => void): (text: string) => void {
  const latest = useRef(send);
  useLayoutEffect(() => {
    latest.current = send;
  });
  return useCallback((text: string) => latest.current(text), []);
}

export const Custom: LeafBlock<"custom"> = ({ props, data, context }) => {
  const { tokens } = context.theme;
  const send = useStableSend(context.actions.send);
  const { version, state } = useCustomBlock(resolveBlockPath(props.file, context.cwd), context.appRevision);
  if (state.status === "loading") return <text fg={tokens.textMuted}>{`Loading ${props.file}…`}</text>;
  if (state.status === "error") {
    return <CustomFailure file={props.file} message={state.message} tokens={tokens} />;
  }
  const UserBlock = state.component;
  return (
    <CustomBoundary key={version} file={props.file} tokens={tokens}>
      <UserBlock data={data} props={props.props ?? NO_PROPS} theme={context.theme} send={send} />
    </CustomBoundary>
  );
};
