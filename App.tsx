import React from 'react';
import {RenderProfiler} from './src';
import DemoScreen from './example/screens/DemoScreen';

function App(): React.JSX.Element {
  return (
    <RenderProfiler enabled={true}>
      <DemoScreen />
    </RenderProfiler>
  );
}

export default App;
