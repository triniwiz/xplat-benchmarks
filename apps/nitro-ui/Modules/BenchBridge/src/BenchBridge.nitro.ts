import { Android, iOS, type HybridObject } from 'nitro-core';

export * from '#nitro/BenchBridge';

export interface DeviceInfo {
  osVersion: string;
  deviceModel: string;
  screenWidth: number;
}

@iOS({ language: 'swift', implementation: { className: 'HybridBenchBridge' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBenchBridge' } })
export declare class BenchBridge extends HybridObject {
  static getInitialUrl(): string | undefined;
  static setUrlListener(callback: (url: string) => void): void;
  static getDeviceInfo(): DeviceInfo;
  static gc(): void;
}
