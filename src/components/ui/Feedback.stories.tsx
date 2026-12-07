import type { Meta, StoryObj } from '@storybook/nextjs';
import { Inbox } from 'lucide-react';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'UI/Feedback',
  component: Alert,
  tags: ['autodocs'],
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Alerts: Story = {
  render: () => (
    <div className="w-[28rem] space-y-3">
      <Alert variant="info" title="Heads up">
        Yield is distributed monthly.
      </Alert>
      <Alert variant="success" title="Yield claimed">
        The transaction was confirmed.
      </Alert>
      <Alert variant="warning">Balances for 1 property could not be read.</Alert>
      <Alert
        variant="error"
        title="Claim failed"
        action={
          <Button size="sm" variant="secondary">
            Retry
          </Button>
        }
      >
        The network did not accept the transaction.
      </Alert>
    </div>
  ),
};

export const Badges: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge>Draft</Badge>
      <Badge variant="primary">Tokenized</Badge>
      <Badge variant="warning">Pending review</Badge>
      <Badge variant="danger">Rejected</Badge>
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <EmptyState
      className="w-[28rem]"
      icon={Inbox}
      title="No transactions yet"
      description="Your share transfers, mints and yield claims will appear here."
      action={<Button>Browse properties</Button>}
    />
  ),
};
