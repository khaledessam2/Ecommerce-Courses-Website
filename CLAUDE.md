# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` (`ng serve`): dev server at http://localhost:4200
- `npm run build` (`ng build`): production build into `dist/Angular-full-course/browser`, which is also the Firebase Hosting `public` dir (`firebase.json`, SPA rewrite to `index.html`)
- `npm test` (`ng test`): unit tests with Vitest via `@angular/build:unit-test` (jsdom)
- Single spec: `ng test --include src/app/pages/home/home.spec.ts`
- Formatting: Prettier (`.prettierrc`: 100 cols, single quotes, Angular parser for HTML). There is no lint target.

Several `*.spec.ts` files are stale CLI scaffolds (e.g. `course-details.spec.ts` imports a nonexistent `ProductDetails`), so a full `ng test` run is expected to fail until they're fixed.

## Architecture

Angular 22 app (a course storefront), built **NgModule-style, not standalone**: `angular.json` schematics default to `standalone: false`, and every component and directive is declared in a module. Bootstrapped with `platformBrowser().bootstrapModule(AppModule)` in `src/main.ts`. Bootstrap CSS and JS are loaded globally through `angular.json`.

### Modules
- `AppModule` declares the eagerly loaded pages (`pages/home/*`, `about`, `contact`) and imports `CoreModule`, `SharedModule` and `AppRoutingModule`.
- `shared/core.module.ts` holds the app-wide providers: zone change detection, `HttpClient` with DI interceptors (`AuthInterceptor`, `LoaderInterceptor`).
- `shared/shared.module.ts` declares and re-exports the shared components and custom directives, and re-exports Common/Forms/ReactiveForms/Router modules. The pipes are standalone, so they are imported and re-exported, not declared. A feature module only needs to import `SharedModule`.
- Lazy feature modules under `modules/`: `CoursesModule` (`/Courses`) and `AuthModule` (`/login`). `Cart` and `Checkout` live in `pages/` but are **declared in `CoursesModule`** and routed under it (`/Courses/cart`, `/Courses/checkout/:id`).

### Routing (`app-routing.module.ts`)
Route paths are capitalized (`/Home`, `/About`, `/Contact`, `/Courses`). Everything except `/login` and `**` sits under a parent route guarded by the functional `CanActivatefn` (`shared/guards/Authguard.ts`). `Contact` uses `CanDeactivation`, which calls the component's `canExit()` (`IDeActivateComponent`). `guards/Authquard.service.ts` is an older class-based version of the same guards. All modules are preloaded (`PreloadAllModules`).

### Backend: Firebase over REST (no Firebase SDK)
- **Auth**: `AuthServices` (`shared/services/Auth.service.ts`) calls the Identity Toolkit REST endpoints (`signInWithPassword`, `signUp`) with `environment.FireBaseApiKey`. The user is held in a `BehaviorSubject<User | null>` and persisted to `localStorage["user"]`. `App.ngOnInit` calls `autoLogin()`, and `autoLogOut` sets a timer for when the token expires. `User.Token` returns `null` once the token has expired.
- **Data**: `CoursesService` reads `${environment.firebaseUrl}courses.json` from the Realtime Database and turns the keyed object into an array with `Object.values`.
- `AuthInterceptor` adds `?auth=<idToken>` **only** to requests whose URL starts with `environment.firebaseUrl`, never to the Auth endpoints.
- `LoaderInterceptor` toggles the `Loader` service (`loading.service.ts`) on every request. It is a simple boolean, not a request counter.
- Environment files are `src/environments/environment.ts` and `environment.development.ts`, swapped through `fileReplacements`.

### State
The services are `providedIn: 'root'` and use RxJS `BehaviorSubject`s: `CartService` exposes `items$`, `count$` and `total$` and persists to `localStorage["cart"]`; `ToastService` drives the `Toaster` component. Components use `inject()`, and several call `ChangeDetectorRef.detectChanges()` by hand after async updates (the root `App` uses `ChangeDetectionStrategy.Eager`).

### Naming
Naming is inconsistent and filenames are case-sensitive in imports: PascalCase files (`Auth.service.ts`, `Authguard.ts`, `Auth.module.ts`), misspellings that are part of the API (`GetCoureses`, `Skelton`, `Heighlight`, `Authquard`), and the newer CLI style with no `.component` suffix (`home.ts` → class `Home`). Match the names that exist; don't "fix" them in passing.
