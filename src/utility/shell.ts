import { exec, execFile } from "node:child_process";
import { promisify } from "node:util";
import z from "zod";

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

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

export const runCommandWithArgsAsync = async (
  command: string,
  args: string[],
): Promise<ShellResult> => {
  try {
    const { stderr, stdout } = await execFileAsync(command, args);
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

export const whichAsync = async (command: string): Promise<string | null> => {
  try {
    const { stdout } = await execAsync(`command -v ${command}`);
    return stdout.trim();
  } catch {
    return null;
  }
};
