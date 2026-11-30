import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VideoCall from "./VideoCall";

const mocks = vi.hoisted(() => {
  const listeners: Record<string, (event: never) => void> = {};
  const toastError = vi.fn();
  const call = {
    participants: vi.fn(() => ({})),
    on: vi.fn((event: string, listener: (event: never) => void) => {
      listeners[event] = listener;
      return call;
    }),
    updateSendSettings: vi.fn(() => Promise.resolve({})),
    join: vi.fn(() => Promise.resolve()),
    leave: vi.fn(() => Promise.resolve()),
    destroy: vi.fn(() => Promise.resolve()),
  };
  return { call, listeners, toastError };
});

vi.mock("@daily-co/daily-js", () => ({
  default: { createCallObject: vi.fn(() => mocks.call) },
}));

vi.mock("sonner", () => ({
  toast: {
    error: mocks.toastError,
    info: vi.fn(),
    success: vi.fn(),
  },
}));

describe("VideoCall media reliability", () => {
  beforeEach(() => {
    Object.keys(mocks.listeners).forEach((event) => delete mocks.listeners[event]);
    vi.clearAllMocks();
  });

  it("explains how to recover when camera permission is denied", () => {
    render(
      <VideoCall
        roomUrl="https://example.daily.co/prayer"
        token="test-token"
        userName="Test"
        onLeave={vi.fn()}
      />,
    );

    act(() => {
      mocks.listeners["camera-error"]?.({
        error: { type: "permissions" },
        errorMsg: { errorMsg: "Permission denied" },
      } as never);
    });

    expect(mocks.toastError).toHaveBeenCalledWith(
      "Camera access is blocked. Allow camera access in your browser settings, then try again.",
    );
  });

  it("advises turning off video when the connection is very weak", () => {
    render(
      <VideoCall
        roomUrl="https://example.daily.co/prayer"
        token="test-token"
        userName="Test"
        onLeave={vi.fn()}
      />,
    );

    act(() => {
      mocks.listeners["joined-meeting"]?.(undefined as never);
      mocks.listeners["network-quality-change"]?.({ threshold: "very-low" } as never);
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Connection is very weak. Turn off your camera to help keep audio clear.",
    );
  });
});
