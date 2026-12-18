const durationUnit = { d: "дн.", h: "ч", m: "мин", s: "сек" } as const;

function localizeLogDuration(duration: string): string {
  return duration.replace(
    /(\d[\d.,]*) (days?|hours?|minutes?|seconds?)\b/gu,
    (_, value: string, unit: string) => value + " " + durationUnit[unit[0] as keyof typeof durationUnit],
  );
}

export function translateBuiltinScriptLog(line: string, builtIn: boolean, russian: boolean): string {
  if (!builtIn || !russian) return line;

  const prefix =
    /^(\[[^\]\r\n]+\] )?((?:hack|grow|weaken|sleep|asleep|getServer(?:MoneyAvailable|MaxMoney|(?:Min|Base)?SecurityLevel)): )(.+)$/u.exec(line);
  if (!prefix) return line;
  const [, stamp = "", api, body] = prefix;
  let localized: string | undefined;

  const timing = /^Executing on '(.+)' in (.+) \(t=(.+)\)(\.?)$/u.exec(body);
  const grow = /^Available money on '(.+)' grown by (.+)\. Gained (.+) hacking exp \(t=(.+)\)\.$/u.exec(body);
  const weaken = /^'(.+)' security level weakened to (.+)\. Gained (.+) hacking exp \(t=(.+)\)$/u.exec(body);
  const success = /^Successfully hacked '(.+)' for (.+) and (.+) exp \(t=(.+)\)$/u.exec(body);
  const stats = /^returned (.+?) for (.+)$/u.exec(body);
  const ownMoney = /^returned player's money: (.+)$/u.exec(body);

  const sleep = /^Sleeping for (.+)\.$/u.exec(body);
  if (sleep && (api === "sleep: " || api === "asleep: ")) {
    localized = "Ожидание: " + localizeLogDuration(sleep[1]) + ".";
  } else if (timing) {
    const [, host, time, threads, dot] = timing;
    const duration = localizeLogDuration(time);
    localized = "Операция на «" + host + "» завершится через " + duration + " (t=" + threads + ")" + dot;
  } else if (grow && api === "grow: ") {
    const [, host, percent, experience, threads] = grow;
    localized =
      "Запас денег на «" + host + "» вырос на " + percent + ". Получено опыта взлома: " +
      experience + " (t=" + threads + ").";
  } else if (weaken && api === "weaken: ") {
    const [, host, security, experience, threads] = weaken;
    localized =
      "Защита «" + host + "» снижена до " + security + ". Получено опыта взлома: " +
      experience + " (t=" + threads + ")";
  } else if (success && api === "hack: ") {
    const [, host, money, experience, threads] = success;
    localized = "С «" + host + "» получено " + money + ". Опыт: " + experience + " (t=" + threads + ")";
  } else if (stats && api.startsWith("getServer")) {
    localized = "Результат для " + stats[2] + ": " + stats[1];
  } else if (ownMoney && api === "getServerMoneyAvailable: ") {
    localized = "Деньги игрока: " + ownMoney[1];
  }

  return localized === undefined ? line : stamp + api + localized;
}
