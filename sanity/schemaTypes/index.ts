import { eventType } from "./eventType";
import { historyPageType } from "./historyPageType";
import { homePageType } from "./homePageType";
import { aboutPageType } from "./aboutPageType";
import { textTypes } from "./textTypes";
import { settingsTypes } from "./settingsTypes";

export const schemaTypes = [homePageType, aboutPageType, eventType, historyPageType, ...textTypes, ...settingsTypes];
