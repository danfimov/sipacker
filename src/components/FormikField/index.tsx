import React from 'react'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import Autocomplete from '@mui/material/Autocomplete'
import MenuItem from '@mui/material/MenuItem'
import Select, { type SelectChangeEvent } from '@mui/material/Select'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import FormHelperText from '@mui/material/FormHelperText'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Slider, { type SliderProps } from '@mui/material/Slider'
import styles from './styles.module.scss'
import FileField from 'components/FileField'
import type { FormikProps, FormikTouched, FormikValues } from 'formik'

interface FieldProps<V extends FormikValues> {
  name: keyof V & string
  formik: Pick<
    FormikProps<V>,
    | 'values'
    | 'errors'
    | 'touched'
    | 'initialValues'
    | 'handleChange'
    | 'setTouched'
    | 'setFieldValue'
  >
}

interface SimpleFieldProps<V extends FormikValues> extends FieldProps<V> {
  label: string
  disabled?: boolean
}

const getError = <V extends FormikValues>({ formik, name }: FieldProps<V>) =>
  formik.errors[name] as string | undefined

const formikMuiErrors = <V extends FormikValues>(props: FieldProps<V>) => ({
  error: Boolean(getError(props)),
  helperText: getError(props),
})

const touch = <V extends FormikValues>({ formik, name }: FieldProps<V>) =>
  formik.setTouched({ ...formik.touched, [name]: true } as FormikTouched<V>)

export function FormikTextField<V extends FormikValues>(
  props: FieldProps<V> & Omit<TextFieldProps, 'name'>
) {
  const { name, formik, ...fieldProps } = props

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    formik.handleChange(e)
    touch({ formik, name })
  }

  return (
    <TextField
      name={name}
      value={formik.values[name] ?? ''}
      onChange={handleChange}
      {...formikMuiErrors({ formik, name })}
      {...fieldProps}
    />
  )
}

export function FormikAutocomplete<V extends FormikValues>(
  props: SimpleFieldProps<V> & { options?: string[] }
) {
  const { formik, name, options = [], label, disabled } = props
  const [inputValue, setInputValue] = React.useState('')

  const handleChange = (_: unknown, value: string[]) => {
    formik.setFieldValue(name, value)
    touch({ formik, name })
  }

  let value: string[] = formik.values[name] ?? []
  if (value.length === 1 && value[0] === '') value = []

  const handleInputChange = (event: React.SyntheticEvent | null, value: string) => {
    if (!event) return
    if (value.slice(-1) === ',') {
      addItem()
    } else {
      setInputValue(value)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addItem()
    } else if (e.key === ',') {
      // (for mobile)
      addItem()
      e.preventDefault()
    }
  }

  const addItem = () => {
    if (!inputValue.trim()) return
    setInputValue('')
    handleChange(null, value.concat(inputValue.trim()))
  }

  return (
    <Autocomplete
      disabled={disabled}
      multiple
      options={options}
      value={value}
      getOptionLabel={option => option}
      freeSolo
      clearOnBlur={false}
      onChange={handleChange}
      inputValue={inputValue}
      onInputChange={handleInputChange}
      renderInput={props => (
        <TextField
          label={label}
          {...props}
          {...formikMuiErrors({ formik, name })}
          placeholder={'Нажмите Enter или запятую, чтобы добавить'}
          onKeyDown={handleKeyDown}
          tabIndex={-1}
        />
      )}
    />
  )
}

export function FormikSelect<V extends FormikValues>(
  props: SimpleFieldProps<V> & { options: Record<string, string> }
) {
  const { formik, name, options, ...field } = props
  const labelId = React.useId()
  // MUI hides the label of an option with an empty value by default
  const emptyOption = '' in options ? { displayEmpty: true, notched: true } : {}
  const error = { error: Boolean(getError({ formik, name })) }

  const handleChange = (e: SelectChangeEvent) => {
    formik.handleChange(e)
    touch({ formik, name })
  }

  return (
    <FormControl fullWidth>
      <InputLabel id={labelId} {...error} shrink={'' in options || undefined}>
        {props.label}
      </InputLabel>
      <Select
        {...field}
        labelId={labelId}
        {...emptyOption}
        name={name}
        value={formik.values[name] ?? ''}
        onChange={handleChange}
        {...error}
      >
        {Object.entries(options).map(([id, label]) => (
          <MenuItem value={id} key={id}>
            {label}
          </MenuItem>
        ))}
      </Select>
      <FormHelperText error>{getError({ formik, name })}</FormHelperText>
    </FormControl>
  )
}

export function FormikCheckbox<V extends FormikValues>(props: SimpleFieldProps<V>) {
  const { formik, name, ...field } = props

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // handleChange turns a missing value into an array
    formik.setFieldValue(name, e.target.checked)
    touch({ formik, name })
  }

  return (
    <FormControlLabel
      control={
        <Checkbox name={name} checked={formik.values[name] ?? false} onChange={handleChange} />
      }
      {...field}
    />
  )
}

export function FormikSlider<V extends FormikValues>(
  props: SimpleFieldProps<V> & Pick<SliderProps, 'step' | 'min' | 'max'>
) {
  const { formik, name, label, ...field } = props
  const [value, setValue] = React.useState<number>(formik.values[name])

  const handleChange = (value: number) => {
    setValue(value)
    touch({ formik, name })
  }

  const { setFieldValue } = formik
  React.useEffect(() => {
    setFieldValue(name, value)
  }, [value, setFieldValue, name])

  return (
    <div className={styles.slider}>
      <span>{label}</span>
      <Slider
        name={name}
        value={value}
        onChange={(_, value) => requestAnimationFrame(() => handleChange(value as number))}
        valueLabelDisplay='auto'
        marks
        {...field}
      />
    </div>
  )
}

export function FormikImageField<V extends FormikValues>(
  props: FieldProps<V> & { label?: string }
) {
  const { formik, name, ...field } = props

  const handleChange = (fileURI: string | undefined) => {
    formik.setFieldValue(name, fileURI ?? '')
    if (fileURI !== undefined || formik.initialValues[name] !== (fileURI ?? '')) {
      touch({ formik, name })
    } else {
      const touched = { ...formik.touched }
      delete touched[name]
      formik.setTouched(touched)
    }
  }

  return <FileField {...field} type='image' value={formik.values[name]} onChange={handleChange} />
}
