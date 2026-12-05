'use client'
import { Children, isValidElement, useState, type ReactNode } from 'react'
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  Dialog,
  DialogTrigger,
  Heading,
  I18nProvider,
  Input,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  SearchField,
} from 'react-aria-components'
import { parseDate } from '@internationalized/date'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const empty = '__all__'
type FieldProps = {
  'aria-label'?: string
  value: string | number
  onValueChange: (value: string) => void
}
export function ArabicFields({ children }: { children: ReactNode }) {
  return <I18nProvider locale="ar-EG-u-ca-gregory">{children}</I18nProvider>
}
export function Choice({
  children,
  value,
  onValueChange,
  required,
  ...props
}: FieldProps & { children: ReactNode; required?: boolean; title?: string }) {
  const [query, setQuery] = useState('')
  const options = Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{ value?: string | number; children: ReactNode }>(child)
    )
      return []
    const label = Children.toArray(child.props.children).join('')
    return [{ id: String(child.props.value ?? label) || empty, label }]
  })
  const searchable = options.length > 8
  return (
    <Select
      aria-label={props['aria-label']}
      className="pulseChoice"
      isRequired={required}
      selectedKey={value === '' ? (required ? null : empty) : String(value)}
      placeholder="اختر"
      onOpenChange={() => setQuery('')}
      onSelectionChange={(key) =>
        onValueChange(key === empty ? '' : String(key))
      }
    >
      <Button className="fieldTrigger" aria-label={props['aria-label']}>
        <SelectValue>
          {() =>
            options.find((o) => o.id === (String(value) || empty))?.label ||
            'اختر'
          }
        </SelectValue>
        <ChevronDown size={16} />
      </Button>
      <Popover
        className="fieldPopup"
        UNSTABLE_portalContainer={
          typeof document !== 'undefined'
            ? (document.fullscreenElement as HTMLElement) || undefined
            : undefined
        }
      >
        {searchable && (
          <SearchField
            aria-label="بحث في الخيارات"
            value={query}
            onChange={setQuery}
          >
            <Input placeholder="بحث في الخيارات…" />
          </SearchField>
        )}
        <ListBox
          aria-label={props['aria-label']}
          items={options.filter(
            (o) =>
              (!required || o.id !== empty) && o.label.includes(query.trim()),
          )}
          renderEmptyState={() => 'لا توجد نتائج'}
        >
          {(o) => (
            <ListBoxItem id={o.id} textValue={o.label} className="fieldOption">
              {({ isSelected }) => (
                <>
                  {o.label}
                  {isSelected && <Check size={16} />}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  )
}
export function DateControl({
  value,
  onValueChange,
  'aria-label': label,
}: FieldProps) {
  const date = value ? parseDate(String(value)) : null
  return (
    <I18nProvider locale="ar-EG-u-ca-gregory">
      <DialogTrigger>
        <Button className="fieldTrigger" aria-label={label}>
          <CalendarDays size={17} />
          {date
            ? date.toDate('UTC').toLocaleDateString('ar-EG', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              })
            : 'اختر التاريخ'}
        </Button>
        <Popover className="fieldPopup calendarPopup">
          <Dialog aria-label={label}>
            {({ close }) => (
              <>
                <Calendar
                  aria-label={label}
                  value={date}
                  onChange={(d) => {
                    onValueChange(d.toString())
                    close()
                  }}
                >
                  {({ state }) => (
                    <>
                      <header>
                        <Button slot="previous">
                          <ChevronRight />
                        </Button>
                        <Heading />
                        <Button slot="next">
                          <ChevronLeft />
                        </Button>
                      </header>
                      <CalendarGrid key={state.visibleRange.start.toString()}>
                        {(d) => <CalendarCell date={d} />}
                      </CalendarGrid>
                    </>
                  )}
                </Calendar>
                <Button
                  onPress={() => {
                    onValueChange('')
                    close()
                  }}
                >
                  مسح التاريخ
                </Button>
              </>
            )}
          </Dialog>
        </Popover>
      </DialogTrigger>
    </I18nProvider>
  )
}
