import { exit } from "node:process";
import { runMainAdventureAsync } from "./adventures/main";
import { ExitCodes } from "./constants/exitCodes";

const mainAsync = async () => {
  const { code } = await runMainAdventureAsync();
  exit(ExitCodes[code]);
};

void mainAsync();
