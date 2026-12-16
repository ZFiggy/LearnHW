# Ideal Gas Law Explorer — Widget Plan

Status: Audience and exploration approach defined. The first implementation is complete at `/chem/ideal-gas-law`; browser and calculation checks have passed. Students explore freely through a clean diagram, choose fixed variables visually, and click for explanations.

Confirmed presentation preferences: prioritize laptop screens, keep the graph optional, and provide obvious clickable controls for explanations. Confirmed: explanations open in small popups beside the clicked item.

## 1. Learning goal

Build an interactive chemistry widget that helps high school students visually understand **PV = nRT** and predict how changing one variable affects another under stated constraints.

Students should be able to:

- Identify pressure (P), volume (V), amount of gas (n), temperature (T), and the gas constant (R).
- Predict the direction and relative size of a change when two variables remain fixed.
- Explain those changes using a particle model and the equation together.
- Recognize that temperature ratios require kelvin and that one equation alone does not determine how all four variables change.

Confirmed prerequisite: students already understand atoms and molecules; explanations should focus on gas behavior rather than introducing those basics. Confirmed explanation style: use plain language and concrete changes, such as “halving the volume doubles the pressure.” Do not require students to understand direct or inverse proportionality terminology. Explain temperature in kelvin through the contextual help. Design for both teacher demonstrations and a short independent exploration.

## 2. Core interaction: change one, calculate another

Confirmed first-version scope: free exploration only, with no quizzes, scores, required questions, prediction gates, or required sequence. Show four variable cards around a clean gas diagram, each with its symbol, name, unit, value, and a large lock control.

- Students choose exactly two fixed variables. A locked value stays at its current value until unlocked.
- Confirmed: show both fixed constraints in the diagram itself, not only on variable cards. For example, visibly secure the piston when volume is fixed and mark the temperature control as held constant when temperature is fixed.
- Of the remaining two variables, one is labeled “Change” and has an active apparatus control; the other is labeled “Responds” and updates automatically. Students can swap these roles only when neither variable is pressure, without changing the current physical state. Pressure is never a directly controlled input.
- Support all six fixed-variable pairs across nine allowed input/response configurations. If pressure is unlocked, it is always the calculated response and the other unlocked variable is the input. If pressure is fixed, either remaining variable may be the input, including temperature/amount exchange when pressure and volume are fixed.
- Confirmed lock placement: students select fixed variables through clickable padlocks beside the piston (volume), thermometer (temperature), gas valve (amount), and pressure gauge (pressure). Keep padlocks, variable labels, and apparatus behavior synchronized. Exactly two variables remain fixed.
- Confirmed lock exchange: clicking an unlocked padlock opens a small prompt asking “Which variable would you like to unlock?” with the two currently fixed variables as choices and a cancel action. Apply the exchange atomically, preserving current values; until a choice is made, the existing pair remains fixed. Clicking a locked padlock can instead ask which unlocked variable should replace it. Never silently replace a chosen lock or leave the simulation with fewer than two constraints.
- Changing locks or swapping input/response roles preserves the current valid state and starts a fresh graph comparison at that state. Reset explicitly restores the original baseline and default locks.
- R is a constant with a clickable explanation, not a variable students can unlock.

The following relationships are examples students can discover, rather than required experiment modes:

| Experiment | Student changes | Widget calculates | Held constant | Relationship |
| --- | --- | --- | --- | --- |
| Compress a gas | Volume | Pressure | Amount, temperature | P is proportional to 1/V |
| Heat a rigid container | Temperature | Pressure | Amount, volume | P is proportional to T |
| Heat a movable piston | Temperature | Volume | Amount, pressure | V is proportional to T |
| Add gas under a movable piston | Amount | Volume | Pressure, temperature | V is proportional to n |
| Add gas to a rigid container | Amount | Pressure | Volume, temperature | P is proportional to n |

Confirmed starting setup: amount and temperature locked, volume adjustable by dragging the piston, and pressure responding automatically. A short instruction says: “Lock two variables, change another, and watch what responds. Click a label or diagram feature to learn why.”

## 3. Visual design and student journey

### Required style guide

Use [the Harvard-Westlake style guide](https://learn.hw.com/admin) as the design reference for the entire widget, including the diagram, controls, graph, and explanation popups. The repository implements `/admin` in `app/src/admin/StyleGuide.tsx`, with shared styles in `app/src/index.css` and `app/src/secondary.css`. Consult these sources during implementation and compare the finished widget with the guide.

- Use the existing `--hw-*` CSS tokens for colors, borders, radii, spacing, and other available design values. Use the approved primary palette (black, HW red, gold) and secondary palette (blue, black, khaki, orange, green), including the defined secondary opacity variants.
- Follow the guide's Source Sans typography and existing heading, body, label, and helper-text classes; inherit the shared font setup.
- Reuse the guide's panels, cards, buttons, form fields, badges, shared icons, and widget layout components where applicable. Match their spacing, borders, focus states, and disabled states.
- Use controls at least 44px high with clear labels and visible focus rings, consistent with the guide. Provide adequately sized targets for variable locks and clickable diagram features.
- Draw the custom chamber, piston, particles, thermometer, gauge, and graph with the same approved palette and visual conventions. Keep variable colors consistent across cards, equation terms, and diagram cues; pair colors with symbols and text.
- Keep the diagram clean and legible. Check text and graph contrast when using the brighter palette colors; use tints for backgrounds rather than relying on pale text.
- Scope new widget styles to the ideal gas explorer and reuse shared styles rather than redefining the site's design system.

### Exploration layout

Fit the full workspace at 1366 × 768 without page scrolling: chamber, all variable controls, lock states, equation, summary, and actions. Place P and V on the left and n and T on the right. Keep exact-value entry and the graph in popups. The unrelated demo footer is omitted on this route. Use a clean schematic with a prominent gas chamber and clearly connected variable cards. Keep sliders and values beside the relevant diagram feature. Stack these sections on smaller screens.

Open the graph in an anchored popup from a clearly labeled “Show graph” button. Opening or closing it must preserve the current state and never expand the page. Show explanations on demand in small contextual popups anchored beside the clicked item. Keep popups within the viewport and reposition them on smaller screens. Keep the rest of the apparatus usable; provide a close button, Escape dismissal, and sensible focus handling.

1. **Explore immediately:** Open to a working diagram with two clearly locked variables and one active control.
2. **Manipulate visually:** Drag the piston to change volume when volume is the input. Confirmed temperature interaction: use “Heat” and “Cool” buttons beneath the container, synchronized with the temperature reading and particle motion. Enable these when temperature is the controlled input; when temperature is fixed or responding, show its status and prevent those buttons from changing it. Confirmed amount interaction: use “Add gas” and “Remove gas” buttons connected visually to a valve on the container, synchronized with the mole reading and representative particle count. Enable these only when amount is the controlled input; otherwise show whether amount is fixed or responding. Confirmed pressure interaction: there is no direct pressure control; the gauge is a readout. Pressure is either fixed or calculated from changes to volume, temperature, or amount. Mirror diagram gestures with labeled keyboard-accessible controls and numeric inputs.
3. **Choose constraints:** Click locks to select the fixed pair, then choose which remaining variable to change. Fixed controls remain readable but cannot be dragged; a responding piston or gauge moves automatically.
4. **Ask through clicking:** Provide a clearly labeled “Explain” or “Why?” button beside each variable, plus a visible “What changed?” explanation control. Click equation symbols, variable labels, the piston, particles, thermometer, pressure gauge, or lock labels to open a small contextual explanation popup beside the clicked item. Make clickable areas visibly discoverable and keyboard accessible; do not rely on hover or unlabeled hotspots. Include a close control.
5. **Connect cause and effect:** Update the selected explanation with the actual values, fixed variables, and observed relationship as students explore. Keep a brief relationship caption visible even when the explanation popup is closed.
6. **Compare or restart:** Let students optionally open the graph to compare starting and current values. Provide reset and pause controls without interrupting exploration.

Explanations should answer concrete questions: “Why did pressure rise?”, “What does locking temperature mean?”, “Why are particles moving faster?”, and “Why does this use kelvin?” Use concise text first, with optional expanded detail. No required assessment flow is part of the first version.

### Container and particles

- Use a 2D chamber with a movable piston when volume is adjustable or responding, and a visibly locked piston when volume is fixed.
- Confirmed apparatus interaction: use a movable piston, rather than a separate sliding lid, to represent fixed or changeable volume. When volume is fixed, visibly lock the piston and prevent dragging. When volume is the controlled input, students drag it to compress or expand the gas; when volume is the calculated response, it moves automatically.
- Confirmed: do not use weights or a gauge slider to control pressure. Students move the piston inward or outward to change volume; pressure responds automatically when it is unlocked. If pressure is fixed, the other unlocked variable responds to piston movement instead.
- Keep a constant chamber cross-section so piston height represents volume proportionally. Include a labeled volume scale.
- Confirmed: represent gas particles as animated dots, with more dots when gas is added and faster motion at higher temperatures. More moles produce more representative dots; higher absolute temperature increases their typical speed approximately with the square root of T for a fixed gas species.
- Use wall-collision highlights as a qualitative pressure cue alongside a numerical pressure gauge. Explain that pressure comes from momentum transferred to the walls; collision counts alone do not determine it.
- Label the animation as a simplified particle illustration. Dots represent groups of particles, and animation time and dimensions are not physical measurements.
- Confirmed simulation approach: calculate equilibrium values from the ideal gas law and use a simplified particle animation to illustrate them, rather than calculating pressure from individual collisions. Treat piston movement as a transition between equilibrium states; the animation is not a molecular dynamics simulation.
- Confirmed: use one generic gas with no gas-species selector. Explain that adding gas changes particle count, while temperature controls typical speed.
- Include pause/resume for particle motion. Controls, readings, graph, and explanations remain usable when paused or reduced motion is enabled.

### Equation, graph, and feedback

- Display PV = nRT with labeled variables, units, substituted values, and the rearrangement used for the calculated response.
- Distinguish controlled, calculated, and fixed variables with text labels as well as color.
- Plot the selected relationship with labeled axes and units, a baseline marker, and a current-state marker. Compression should visibly produce a curved inverse relationship.
- Give specific feedback, such as: “With temperature and amount fixed, halving the volume doubles the pressure.”
- Keep feedback close to the controls. Avoid continuously announcing animation frames to screen readers.

## 4. Scientific model and boundaries

- Confirmed units: liters (L), atmospheres (atm), moles (mol), and kelvin (K), with R = 0.082057 L·atm·mol⁻¹·K⁻¹.
- Accepted baseline: n = 0.10 mol, T = 300 K, V = 2.50 L, and P calculated as approximately 0.985 atm. Store the unrounded pressure when it becomes a fixed value.
- Accepted suggested input ranges: V = 1–5 L, T = 150–600 K, and n = 0.05–0.20 mol. Implemented pressure bounds: 0.1–10 atm, covering all combinations within the chosen volume, temperature, and amount bounds. Ensure the container and graph support the full resulting output ranges for every experiment.
- Require finite, positive values for ordinary equilibrium states. The explicitly labeled 0 K boundary preview is separate from equilibrium state and does not feed zero or infinite values into the solver. Reject unsupported inputs with clear inline feedback; never silently clamp a calculated result and break the equation.
- Preserve full numerical precision internally and round only for display.
- If a Celsius reference is shown, calculate it as T(K) − 273.15. All calculations and temperature ratios use kelvin.
- State that this is an ideal gas model: particle volume and intermolecular forces are neglected. Real gases can deviate, particularly at high pressure or low temperature.
- For compression at fixed temperature, explain that heat can exchange with the surroundings to maintain temperature. Compression does not automatically mean heating in this experiment.
- For constant-pressure experiments, explain that a loaded piston moves until gas pressure balances a fixed external pressure. Adding gas is an intentional transfer into the chamber.

## 5. Example relationships and content checks

Use these baseline-based examples to validate the model and write contextual explanations. They are reference cases, not a required student challenge sequence:

| Challenge | Fixed variables | Expected result |
| --- | --- | --- |
| Halve volume from 2.50 L to 1.25 L | n, T | Pressure doubles to approximately 1.97 atm |
| Raise temperature from 300 K to 600 K in a rigid chamber | n, V | Pressure doubles |
| Raise temperature from 300 K to 450 K under a movable piston | n, P | Volume increases by 50% to 3.75 L |
| Double amount from 0.10 mol to 0.20 mol under a movable piston | P, T | Volume doubles to 5.00 L |
| Double amount in a rigid chamber | V, T | Pressure doubles |

Include a clickable explanation titled “If temperature increases, must pressure increase?” Explain that the answer depends on constraints: pressure rises in a rigid chamber, while a movable piston can allow volume to rise at constant pressure.

## 6. Implementation in this repository

Use the existing React, TypeScript, and Vite application and its widget styles.

| File | Planned responsibility |
| --- | --- |
| `app/src/widgets/chem/ideal-gas-law/index.tsx` | Variable locks, input/response selection, controls, readings, and contextual explanations |
| `app/src/widgets/chem/ideal-gas-law/model.ts` | Gas-law solver for each response variable, constraint transitions, validation, and baseline |
| `app/src/widgets/chem/ideal-gas-law/model.test.ts` | Scientific relationships, invariants, and input boundaries |
| `app/src/widgets/chem/ideal-gas-law/GasChamber.tsx` | Responsive particle illustration, piston, and motion controls |
| `app/src/widgets/chem/ideal-gas-law/RelationshipGraph.tsx` | SVG relationship curve, baseline, and current marker |
| `app/src/App.tsx` | Lazy-loaded `/chem/ideal-gas-law` route |
| `app/src/pages/Chem.tsx` | Chemistry discovery card |
| `app/src/secondary.css` | Scoped widget styles using existing design conventions |

Reuse `WidgetShell` and suitable controls from `app/src/components/widget.tsx`, and `Tex` from `app/src/components/tex.tsx` for formulas. Prefer SVG or canvas for particles and SVG for the graph without a new dependency.

Store the fixed-variable pair, their full-precision values, the chosen input variable/value, the comparison baseline, and the selected explanation. Derive the response, graph, and relationship text from that state. Keep animation state separate from scientific calculations. Reset restores the default locks and baseline, clears comparisons, and closes contextual explanations. Clean up animation loops when leaving the page.

Confirmed persistence behavior: refreshing or reopening the widget restores the default setup. Keep exploration state in memory; do not restore it from browser storage or a backend.

Confirmed access: students can open and use the widget immediately without an account or sign-in.

Support solving for any variable: P = nRT/V, V = nRT/P, n = PV/(RT), and T = PV/(nR). Define supported positive bounds for all four variables, including pressure. Compute the valid input interval from both the input bounds and response bounds for the selected fixed values. A control stops at that interval with an explanation; do not clamp the response independently. Expand the visual scale when necessary and label it so a rescaled chamber cannot imply a false volume comparison.

## 7. Build sequence

- [x] Define the topic, audience, and overall learning goal.
- [x] Define free exploration, visual variable locks, and explanations opened by clicking.
- [x] Establish `https://learn.hw.com/admin` and its repository implementation as the required style guide.
- [x] Confirm laptop-first presentation, an optional graph, and visible explanation controls.
- [x] Finalize the variable-card layout, lock exchange interaction, and contextual explanation text.
- [x] Implement the model, validation, and focused scientific tests.
- [x] Build one complete compression experiment with controls, piston, equation, and graph.
- [x] Support all six fixed-variable pairs and nine allowed input/response configurations, with pressure only fixed or calculated.
- [x] Add direct diagram manipulation, clickable explanations, reset, and pause/resume.
- [x] Add the route and chemistry discovery card.
- [x] Verify scientific accuracy, accessibility, responsive behavior, and production build.

## 8. Validation and completion criteria

- Verify PV and nRT agree within floating-point tolerance for every fixed-variable pair and input/response direction, including boundary inputs.
- Test all nine allowed input/response configurations and reject pressure as an input, including inverse temperature/amount behavior at fixed pressure and volume, fixed-variable invariants, and invalid inputs.
- Test lock exchanges, role swaps, cancellation, and valid input intervals; changing roles must preserve the current state and equation.
- Verify that displayed rounding never feeds back into calculations.
- Manually check the baseline, reference examples, lock changes, role swaps, direct manipulation, clicked explanations, reset, paused motion, and direct route loading.
- Confirm that visual volume, representative particle count, temperature cues, equation, and graph agree with the current state.
- Check keyboard operation, labels, visible focus, color-independent cues, reduced motion, and a narrow mobile viewport.
- Check the main layout at 1366 × 768, graph-toggle state preservation, and explanation-popup placement and access while manipulating variables. Students should be able to find explanations without guessing which diagram features are clickable.
- Compare the widget with `/admin` on desktop and mobile: typography, approved color tokens, panels, controls, icons, spacing, and interaction states should follow the guide. Include the custom diagram and graph in this review.
- From `app/`, run `npm run build`, `npm run lint`, and `npm test`; distinguish existing failures from new regressions.

The first version is complete when students can change a variable, identify what stays fixed, observe a consistent visual response, and explain it using PV = nRT. Required quizzes, guided activity sequences, accounts, saved progress, real-gas modeling, gas-species comparisons, and publishing are outside the proposed first version.

## 9. Implementation validation

- Added the explorer route and Chemistry discovery card; publishing has not been requested or performed.
- All 278 Vitest tests pass, including 22 new model tests covering nine configurations, lock exchanges, limits, and classroom relationships.
- Browser checks cover piston dragging and arrow keys, heat/cool and gas controls, lock prompts and cancellation, fixed pressure, input-role swaps, popups, optional graph, reset and refresh, pause, and reduced motion.
- Checked layouts at 1366 × 768, 768px, 390px, and 320px widths. The widget navigation wraps on small screens without changing other routes.
- Changed TypeScript files pass ESLint. Repository-wide lint reports existing errors in unrelated history, lesson, and Vyper files.

## 10. Confirmed refinements

- P/V controls sit on the left; n/T controls sit on the right, with the corresponding gauge and valve moved as well.
- The complete laptop workspace fits 1366 × 768 without page scrolling. Smaller screens reflow naturally. Graph and exact-value entry open as anchored popups.
- Clickable equation symbols have button surfaces, question marks, and a visible explanation hint.
- Piston and pressure-needle transitions are smoothed. The larger gauge includes calibrated ticks, a digital pressure value, and increasing/decreasing labels. Heat/cool actions show thermal waves; gas actions show particles moving through the valve. Pause and reduced motion suppress decorative animation.
- When temperature is unlocked, “Explore 0 K” opens a clearly labeled boundary preview and explanation. Particle motion stops in the classical illustration. With amount and volume fixed, pressure tends to zero; with amount and positive pressure fixed, volume tends to zero; with positive pressure and volume fixed, no finite amount can satisfy the equation.
- The 0 K view is explicitly a model limit rather than an achievable equilibrium. The valid state is retained separately. Returning restores it; exchanging locks exits the preview before changing constraints.
- Verified no-scroll laptop geometry, popup graph, all three boundary outcomes and return, pressure direction, thermal and gas controls, pause/reduced motion, and mobile widths in Chrome.

## 11. Critique fixes implemented

- Fixed controls now offer contextual actions to change locks for heating, gas transfer, or piston movement. After choosing the replacement lock, the requested variable becomes the input directly.
- The visible footer reports cause and effect, including doubling, halving, or percentage changes, plus which quantities stayed fixed.
- Scoped instructional text uses the darker HW black token. The larger apparatus renders instrument labels at approximately 14px on the target laptop.
- The graph popup positions itself away from the active variable card and remains open while students manipulate the apparatus. Escape and Close still dismiss it; other explanation popups retain outside-click dismissal.
- Ordinary readings use deliberate display precision and graphs use clean tick intervals. Calculations retain their original precision; exact entry and more precise readings remain available in the existing popup.
- All 287 tests pass, the production build succeeds, and changed TypeScript files pass ESLint. Browser checks verify the five fixes, live graph changes with piston/heat/gas actions, no-scroll and no-overlap layout at 1366 × 768, the 0 K preview, and narrow-screen widths.

## 12. Student feedback refinements

- Labeled the moving piston handle and added a visible “Piston = movable lid” explanation button describing compression, expansion, clamps, and automatic movement.
- Simplified the variable cards: labels occupy their own row, lock actions sit beside readings, and fixed status has a small padlock. Replaced the filled “Edit locks” buttons with a quieter “Change” action and updated the fixed-pair instruction.
- Removed orange rings around particles at wall collisions, as requested in `feedback.md`. Particle motion, heat/cool waves, gas-transfer animation, controls, and existing explanations remain available.
- Browser checks cover the new explanation, lock selection, keyboard piston movement, graph and exact-value controls, heating and gas transfer, 0 K, and viewport fit at 1366 × 768 plus 390px and 320px widths. All 290 tests pass; changed TypeScript files pass ESLint. Repository-wide lint still reports unrelated existing errors.
