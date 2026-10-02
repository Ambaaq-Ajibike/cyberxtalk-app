export type Messages = Readonly<Record<string, string>>;
export type Values = Readonly<Record<string, string | number>>;
export function createTranslator(messages: Messages) {
  return (key: string, values?: Values): string => {
    const message = Object.hasOwn(messages, key) ? messages[key]! : key;
    return message.replace(/\{(\w+)\}/g, (match, name: string) => values && Object.hasOwn(values, name) ? String(values[name]) : match);
  };
}
export type Translator = ReturnType<typeof createTranslator>;
