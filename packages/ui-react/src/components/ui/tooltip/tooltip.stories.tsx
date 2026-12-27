import type { StoryObj, StrictMeta } from '@storybook/react-vite'
import { Plus } from 'lucide-react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * A popup that displays information related to an element when the element
 * receives keyboard focus or the mouse hovers over it.
 */
const meta = {
  title: 'ui/Tooltip',
  component: TooltipContent,
  tags: ['autodocs'],
  argTypes: {
    side: {
      options: ['left', 'right', 'bottom', 'top', 'inline-end', 'inline-start'],
      control: {
        type: 'radio',
      },
    },
    children: {
      control: 'text',
    },
  },
  args: {
    side: 'top',
    children: 'Add to library',
  },
  parameters: {
    layout: 'centered',
  },
  render: (args) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Plus className="h-4 w-4" />
          <span className="sr-only">Add</span>
        </TooltipTrigger>
        <TooltipContent {...args} />
      </Tooltip>
    </TooltipProvider>
  ),
} satisfies StrictMeta<typeof TooltipContent>

export default meta

type Story = StoryObj<typeof meta>

/**
 * The default form of the tooltip.
 */
export const Default: Story = {}

/**
 * Use the `bottom` side to display the tooltip below the element.
 */
export const Bottom: Story = {
  args: {
    side: 'bottom',
  },
}

/**
 * Use the `left` side to display the tooltip to the left of the element.
 */
export const Left: Story = {
  args: {
    side: 'left',
  },
}

/**
 * Use the `right` side to display the tooltip to the right of the element.
 */
export const Right: Story = {
  args: {
    side: 'right',
  },
}

export const ShouldShowOnHover: Story = {
  name: 'when hovering over trigger, should show hover tooltip content',
  tags: ['!dev', '!autodocs'],
  play: async ({ canvasElement, step }) => {
    const canvasBody = within(canvasElement.ownerDocument.body)
    const triggerBtn = canvasBody.getByRole('button', { name: /add/i })

    await step('hover over trigger', async () => {
      await userEvent.hover(triggerBtn)
      await waitFor(async () => {
        const tooltipElement = canvasElement.ownerDocument.body.querySelector(
          '[data-radix-popper-content-wrapper]',
        )
        await expect(tooltipElement).toBeVisible()
      })
    })

    await step('unhover trigger', async () => {
      await userEvent.unhover(triggerBtn)
      await waitFor(async () => {
        const tooltipElement = canvasElement.ownerDocument.body.querySelector(
          '[role="tooltip"][data-state="closed"]',
        )
        await expect(tooltipElement).toBeInTheDocument()
      })
    })
  },
}
