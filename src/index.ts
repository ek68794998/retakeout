import { exit } from "node:process";
import { runMainAdventureAsync } from "./adventures/main";
import { ExitCodes } from "./constants/exitCodes";

const mainAsync = async () => {
  const exitCode = await runMainAdventureAsync();
  exit(ExitCodes[exitCode]);
};

void mainAsync();
