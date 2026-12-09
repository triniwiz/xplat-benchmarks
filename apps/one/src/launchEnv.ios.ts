import { BenchEnv } from '../native/BenchEnv/BenchEnv.swift';

export function readLaunchEnvUrl(): Promise<string | null> {
  return BenchEnv.launchUrl();
}
