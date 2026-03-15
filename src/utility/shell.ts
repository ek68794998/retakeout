import { exec } from "node:child_process";
import { promisify } from "node:util";
import z from "zod";

const execAsync = promisify(exec);

const shellErrorSchema = z.object({
  code: z.number().optional(),
  stderr: z.string().optional(),
  stdout: z.string().optional(),
});

export interface ShellResult {
  exitCode: number;
  stderr: string;
  stdout: string;
}

export const commandExistsAsync = async (command: string): Promise<boolean> => {
  try {
    await execAsync(`command -v ${command}`);
    return true;
  } catch {
    return false;
  }
};

export const runCommandAsync = async (
  command: string,
): Promise<ShellResult> => {
  try {
    const { stderr, stdout } = await execAsync(command);
    return { exitCode: 0, stderr, stdout };
  } catch (e: unknown) {
    const error = shellErrorSchema.parse(e);
    return {
      exitCode: error.code ?? 1,
      stderr: error.stderr ?? "",
      stdout: error.stdout ?? "",
    };
  }
};
