import type { Meta, StoryObj } from '@storybook/nextjs';
import { Field } from './Field';
import { Input, Select, Textarea } from './Input';

const meta = {
  title: 'UI/Form fields',
  component: Field,
  tags: ['autodocs'],
  args: { label: 'City', children: <Input /> },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TextInput: Story = {
  args: {
    label: 'City',
    hint: 'Partial names match, e.g. "lis".',
    children: <Input placeholder="Any city" />,
  },
};

export const WithError: Story = {
  args: {
    label: 'Number of shares',
    error: 'Please enter a whole number between 1 and 10,000.',
    children: <Input type="number" defaultValue="0" />,
  },
};

export const SelectInput: Story = {
  args: {
    label: 'Type',
    children: (
      <Select defaultValue="">
        <option value="">Any type</option>
        <option value="residential">Residential</option>
        <option value="commercial">Commercial</option>
      </Select>
    ),
  },
};

export const TextareaInput: Story = {
  args: {
    label: 'Note (optional)',
    children: <Textarea rows={3} placeholder="Add a note for this decision" />,
  },
};
