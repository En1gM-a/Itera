# Itera

[Open Itera](https://en1gm-a.github.io/Itera/) · Created by Louis Miguel Falcon for CE351

Solve equations and linear systems, compare numerical methods, and explore civil engineering examples in your browser. To use Itera offline, build the project with Node 24 and npm, then open `dist/index.html`.

## Running locally

- Run `npm ci` once in a fresh checkout.
- Run `npm run dev` for the Vite development server.
- Run `npm test` to verify numerical methods and engineering examples.
- Run `npm run build` to check TypeScript and generate a standalone dist/index.html.
- Run `npm start` to serve that file at http://localhost:5173. Press Ctrl+C to stop the terminal server.

## Bridge at Dawn

The homepage opens with a four-second sunrise on the first visit and a two-second version after that on the same browser. Both times include the transition to Solve. Use **Open solver** or Escape to skip ahead, or pause the intro with the timer button. Switching tabs pauses the timer. Reduced motion displays a still illustration. If local storage is unavailable, each new visit uses the four-second version.

Bookmark [Solve](https://en1gm-a.github.io/Itera/#solve), [Learn](https://en1gm-a.github.io/Itera/#learn), [Compare](https://en1gm-a.github.io/Itera/#compare) or [CE Practice](https://en1gm-a.github.io/Itera/#ce-practice) for direct access. **Help → Replay intro** shows the full scene again and returns to the current section.

## Classroom walkthrough

1. In Solve, start with x³ − 3x − 1 at x₀ = 2.3. The value is 4.267 and the slope is 12.87. Subtracting 4.267 / 12.87 gives the next estimate, roughly 1.968454.
2. Select Next step or drag the slider. The point, substitution and table follow the current calculation. The summary keeps the final estimate. Try Focus step to see smaller changes. Use the arrow keys on a focused graph to pan and Reset view to return to the original scale.
3. Select Pick guess for Newton-Raphson or fixed-point iteration. Tap the graph, or use the left and right arrow keys and press Enter. Try a Newton guess of −2 or 0 to explore other roots. Each run looks for one solution.
4. Switch to Learn to play a worked example, then Compare to watch two to four methods. Drag across the chart to inspect a step. Each row stops at its own last step. Select Final results to jump to the end.
5. Choose Linear system. The default system has solution (1, 2, 3). Use the matrix playback to explain elimination and back substitution. Compare Jacobi with Gauss-Seidel.
6. Explore CE Practice and answer a quick check before loading a case into the solver. The case name links back to your answer. Units stay with the original equation or matrix when you change methods. The score lasts until you reload the page.

## Scientific keypad

Open Keypad under Equation or beside the fixed-point function. Use AC to start over. The fraction key places the cursor in the numerator. Enter a value and press → to move below the bar. Press → again to leave the fraction. Tap either part to replace it. The Text button exposes the editable expression for a stacked fraction.

For example, press AC, the fraction key, x, +, 1, →, 4, =, 3 and Solve. Newton-Raphson should give x = 11. Trigonometric functions use radians. Use the base-10 key for common logarithms and ln for natural logarithms.

## Engineering models

On phones and tablets, tap the crane, bridge or tower in the skyline, or select **Models** to see all five experiments. On larger screens, select the bridge or any floating structure beside the workspace. Drag a model or use its slider to explore bridge reactions, crane moments, building height, steel mass or pipe flow. The illustrations and calculations are simplified classroom examples.

Use the wind icon to pause decorative motion. The setting is saved locally. A system preference for reduced motion also disables these effects.

## Implementation

- src/expression.ts parses real arithmetic, parentheses, powers, implicit products, common functions and a single equality. It propagates values and slopes using forward differentiation. Trigonometric input is in radians. Use explicit multiplication when combining names. The log and ln functions use base e.
- src/solver.ts produces one snapshot per numerical update. Root methods check the absolute residual. Nonzero residuals also require a finite local Newton correction no larger than sqrt(tolerance) times max(1, |x|). These are approximate numerical checks. A successful run does not prove existence, uniqueness or accuracy in x. Cross-check the graph, range and residual, especially near discontinuities or nearly flat functions.
- For matrices the residual is the maximum absolute entry of Ax − b. Direct methods count row operations and back substitutions. During elimination the table tracks a partial solution with unknown entries initialized to zero. LU transforms the right side alongside the upper factor. Iterative methods count sweeps from an initial zero vector. Use well-conditioned systems for classroom examples.
- src/Graph.tsx plots the same step objects used by src/Results.tsx. src/Study.tsx and src/content.ts contain the lessons, comparison view and five simplified engineering cases.
- History stores up to 12 successful solves on this device. Clear it from History. No backend, accounts or external API are required.

## GitHub Pages

GitHub Actions tests and builds each push to `main`, then publishes the result to [GitHub Pages](https://en1gm-a.github.io/Itera/). You can also run [Publish Itera](https://github.com/En1gM-a/Itera/actions/workflows/pages.yml) manually.

## Licenses

The generated HTML includes license notices for React, React DOM, Scheduler, Motion and its runtime packages, Archivo and JetBrains Mono.
