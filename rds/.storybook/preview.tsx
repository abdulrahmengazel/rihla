import type {Preview} from '@storybook/react-vite';
import {ThemeProvider} from '../src';
const preview:Preview={globalTypes:{theme:{description:'Theme',toolbar:{items:['light','dark','system']}}},initialGlobals:{theme:'light'},decorators:[(Story,context)=><ThemeProvider theme={context.globals.theme}><Story/></ThemeProvider>]};export default preview;