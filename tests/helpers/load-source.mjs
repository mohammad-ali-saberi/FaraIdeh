import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

export function loadSource(url, imports) {
  const require = createRequire(url);
  const source = readFileSync(url, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  Function(
    'require',
    'module',
    'exports',
    outputText,
  )((name) => (Object.hasOwn(imports, name) ? imports[name] : require(name)), mod, mod.exports);
  return mod.exports;
}
