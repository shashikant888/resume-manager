# Understanding TypeScript Migrations

When converting a pure JavaScript (`.js`) project to TypeScript (`.ts`), we introduce several new core moving pieces. TypeScript is not a natively runnable language in the Node runtime; it is a "superset" of JavaScript that needs to be "compiled" (or "transpiled") back down to raw `.js` before Node.js can execute it.

Here is a breakdown of why we need the specific files introduced during the migration.

## 1. Why do we need `tsconfig.json`?
The `tsconfig.json` file is the brain of the TypeScript compiler (`tsc`). It tells TypeScript exactly how to interpret your code and how it should output the final JavaScript.
- **`target`**: Tells TypeScript what version of JavaScript to spit out. If we put `ES5`, it will convert modern features (like `async/await`) into older, clunkier JavaScript so outdated browsers can read it. For modern Node, we set it to `ES2022`.
- **`outDir`**: This tells the compiler where to put the finalized `.js` files (in our case, `"./dist"`).
- **`strict`**: This enforces TypeScript's safety features. If it's `true`, the compiler will yell at you if you forget to declare what type a variable is.
- **`module`**: Dictates how files are imported/exported.

Without this file, the `tsc` command wouldn't know where to look for your code, how strict it should be, or where to put the compiled result.

## 2. Why do we need the `dist/` folder?
Because Node.js cannot execute `src/convert.ts` directly, we must compile the `.ts` file into a `.js` file.
- `src/` (Source): Where you write your human-readable, strictly-typed TypeScript code.
- `dist/` (Distribution): Where the machine-readable JavaScript code lands after compilation.

When you run `npm run build`, the compiler reads `src/convert.ts`, strips away all the type definitions (because JavaScript doesn't understand types like `: string` or `interface`), and spits out a raw `dist/convert.js` equivalent. Your `package.json` is configured to run `./dist/convert.js` when users type the `resume` command. 
*Note: You should usually add the `dist/` directory to your `.gitignore` because it is auto-generated code.*

## 3. Why do we need `types.d.ts`?
The `.d.ts` (Declaration TypeScript) file is a bridging file.
TypeScript's main goal is to know the "shape" of every variable and module in your codebase. If you install a library like `inquirer`, it comes with built-in TypeScript definitions, so TS knows exactly what functions `inquirer` has.
However, sometimes npm libraries are written in pure old Javascript and the authors never created type definitions for them. In our project, both `html-to-docx` and `md-to-pdf` are examples of this. 

If you try to `import { mdToPdf } from 'md-to-pdf'` without a declaration, TypeScript will throw an error saying *"Could not find a declaration file for module 'md-to-pdf'"*, because it has no idea what that module is or what functions exist inside it.

By creating a `types.d.ts` file and adding:
```ts
declare module 'md-to-pdf';
```
...you are essentially telling the compiler: *"Trust me, this module exists. Ignore the type checking for it and just let me import it as if it were an `any` type."*

## 4. How to use this workflow
Now that you have migrated, your development workflow changes slightly:

1. **Write Code**: You only ever edit files inside the `src/` folder (`src/convert.ts`). Never edit `dist/convert.js` manually, as your changes will be overwritten the next time you build.
2. **Build Code**: Before you can run your new code, you must compile it by running:
   ```bash
   npm run build
   ```
   *(This runs the `tsc` command under the hood, reading your `tsconfig.json` and generating the `dist/` folder).*
3. **Run Code**: Execute the compiled code:
   ```bash
   npm start
   ```
   *(Which runs `node dist/convert.js`).*

There are also tools like `tsx` or `ts-node` that can run `.ts` files on the fly without needing a build step (for local testing), but for a published CLI tool, deploying the `dist/` folder of raw JavaScript is the standard practice.
