import { startShell } from './ns-common/shell';
import { masonChrome } from './chrome';
import { masonDiagnostics } from './ns-common/mason-diagnostics';
import { build } from './scenarios';

startShell({ app: 'ns-core-mason-compiled', title: 'NativeScript Core + Mason (Compiled)', build, chrome: masonChrome(), diagnostics: masonDiagnostics });
