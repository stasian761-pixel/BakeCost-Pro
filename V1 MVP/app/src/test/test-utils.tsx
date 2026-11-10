import type React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

export function render(ui: React.ReactElement) {
  let rootInstance: ReactTestRenderer.ReactTestRenderer | undefined;
  act(() => {
    rootInstance = ReactTestRenderer.create(ui);
  });

  if (!rootInstance) {
    throw new Error('Failed to create ReactTestRenderer instance');
  }

  const instance = rootInstance;

  return {
    root: instance.root,
    toJSON: () => instance.toJSON(),
    getByText: (text: string | RegExp) => {
      const match = instance.root.find((node) => {
        if (typeof node.type === 'string' && typeof node.props.children === 'string') {
          return typeof text === 'string'
            ? node.props.children === text
            : text.test(node.props.children);
        }
        return false;
      });
      if (!match) throw new Error(`Element with text "${text}" not found`);
      return match;
    },
    queryByText: (text: string | RegExp) => {
      const matches = instance.root.findAll((node) => {
        if (typeof node.type === 'string' && typeof node.props.children === 'string') {
          return typeof text === 'string'
            ? node.props.children === text
            : text.test(node.props.children);
        }
        return false;
      });
      return matches.length > 0 ? matches[0] : null;
    },
    getByRole: (role: string) => {
      const match = instance.root.find(
        (node) => typeof node.type === 'string' && node.props.accessibilityRole === role,
      );
      if (!match) throw new Error(`Element with accessibilityRole "${role}" not found`);
      return match;
    },
    getByTestId: (testId: string) => {
      const match = instance.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === testId,
      );
      if (!match) throw new Error(`Element with testID "${testId}" not found`);
      return match;
    },
  };
}

export const fireEvent = {
  press: (node: ReactTestRenderer.ReactTestInstance) => {
    act(() => {
      if (node.props.onPress && !node.props.disabled) {
        node.props.onPress();
      }
    });
  },
};
