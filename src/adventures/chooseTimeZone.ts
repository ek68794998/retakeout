import { autocomplete, isCancel, outro } from "@clack/prompts";
import { DateTime } from "luxon";
import type { AdventurePromise } from "./models";

const formatTimeZoneLabel = (tz: string) => {
  const [_region, city, ...rest] = tz.replace(/_/g, " ").split("/");
  return rest.length ? `${city} (${rest.join(", ")})` : city ? city : tz;
};

export const runChooseTimeZoneAdventureAsync = async (): AdventurePromise<{
  timeZone: string;
}> => {
  const availableTimeZones = Intl.supportedValuesOf("timeZone");
  const localTimeZone = DateTime.local().zoneName;

  const timeZone = await autocomplete({
    initialValue: localTimeZone,
    message:
      "Google Takeout does not include time zone data with its files. Which time zone would you like to apply to your photos?",
    options: availableTimeZones
      .map((tz) => ({
        label: formatTimeZoneLabel(tz),
        value: tz,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  });

  if (isCancel(timeZone)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  return { code: "success", timeZone };
};
