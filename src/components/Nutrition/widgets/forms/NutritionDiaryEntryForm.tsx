import { Autocomplete, Button, FormControlLabel, InputAdornment, MenuItem, Select, Stack, Switch, TextField } from "@mui/material";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
import { DiaryEntry } from "@/components/Nutrition/models/diaryEntry";
import { Ingredient } from "@/components/Nutrition/models/Ingredient";
import { Meal } from "@/components/Nutrition/models/meal";
import { NutritionWeightUnit } from "@/components/Nutrition/models/weightUnit";
import { useAddDiaryEntryQuery, useEditDiaryEntryQuery } from "@/components/Nutrition/queries";
import { IngredientAutocompleter } from "@/components/Nutrition/widgets/IngredientAutocompleter";
import { Form, Formik } from "formik";
import { DateTime } from "luxon";
import React, { useState } from 'react';
import { useTranslation } from "react-i18next";
import { dateToYYYYMMDD } from "@/core/lib/date";
import * as yup from "yup";

const GRAM_UNIT_VALUE = 'g';

type NutritionDiaryEntryFormProps = {
    planId: number,
    entry?: DiaryEntry,
    mealId?: number | null,
    meals?: Meal[],
    closeFn?: () => void,
}

// Parse an optional numeric form value ('' -> null)
const toNumberOrNull = (value: unknown): number | null => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }
    const n = Number(value);
    return isNaN(n) ? null : n;
};

export const NutritionDiaryEntryForm = ({ planId, entry, mealId, meals, closeFn }: NutritionDiaryEntryFormProps) => {

    const meal = mealId === undefined ? null : mealId;
    const mealObjs = meals === undefined ? [] : meals;

    const [t, i18n] = useTranslation();
    const addDiaryQuery = useAddDiaryEntryQuery(planId);
    const editDiaryQuery = useEditDiaryEntryQuery(planId);
    const [dateValue, setDateValue] = useState<DateTime | null>(entry ? DateTime.fromJSDate(entry.datetime) : DateTime.now());
    const [selectedMeal, setSelectedMeal] = useState<number | null>(meal);
    const [isCustom, setIsCustom] = useState<boolean>(entry?.isCustom ?? false);

    const [selectedUnit, setSelectedUnit] = useState<NutritionWeightUnit | null>(entry?.weightUnit ?? null);
    const [weightUnits, setWeightUnits] = useState<NutritionWeightUnit[]>(entry?.ingredient?.weightUnits ?? []);

    const ingredientSchema = yup.object({
        amount: yup
            .number()
            .required(t('forms.fieldRequired'))
            .max(1000, t('forms.maxValue', { value: '1000' }))
            .min(1, t('forms.minValue', { value: '1' })),
        ingredient: yup
            .number()
            .nullable()
            .moreThan(0, t('forms.fieldRequired'))
            .required(t('forms.fieldRequired')),
        datetime: yup
            .date()
            .required(t('forms.fieldRequired')),
    });

    const customSchema = yup.object({
        customEnergy: yup
            .number()
            .typeError(t('forms.fieldRequired'))
            .required(t('forms.fieldRequired'))
            .min(0, t('forms.minValue', { value: '0' })),
        datetime: yup
            .date()
            .required(t('forms.fieldRequired')),
    });

    const handleUnitChange = (value: string) => {
        if (value === GRAM_UNIT_VALUE) {
            setSelectedUnit(null);
        } else {
            const unit = weightUnits.find(u => u.id === Number(value));
            setSelectedUnit(unit ?? null);
        }
    };

    return (
        (<Formik
            initialValues={{
                datetime: entry?.datetime ?? new Date(),
                amount: entry?.amount ?? 0,
                ingredient: entry?.ingredientId ?? null,
                customName: entry?.customName ?? '',
                customEnergy: entry?.customEnergy ?? '',
                customProtein: entry?.customProtein ?? '',
                customCarbohydrates: entry?.customCarbohydrates ?? '',
                customFat: entry?.customFat ?? '',
            }}
            validationSchema={isCustom ? customSchema : ingredientSchema}
            onSubmit={async (values) => {

                const commonParams = {
                    planId: planId,
                    mealId: selectedMeal,
                    datetime: values.datetime,
                };

                const buildEntry = () => {
                    if (isCustom) {
                        return {
                            ...commonParams,
                            ingredientId: null,
                            amount: null,
                            weightUnitId: null,
                            weightUnit: null,
                            customName: values.customName !== '' ? String(values.customName) : null,
                            customEnergy: toNumberOrNull(values.customEnergy),
                            customProtein: toNumberOrNull(values.customProtein),
                            customCarbohydrates: toNumberOrNull(values.customCarbohydrates),
                            customFat: toNumberOrNull(values.customFat),
                        };
                    }
                    return {
                        ...commonParams,
                        amount: Number(values.amount),
                        ingredientId: values.ingredient!,
                        weightUnitId: selectedUnit?.id ?? null,
                        weightUnit: selectedUnit,
                    };
                };

                if (entry) {
                    editDiaryQuery.mutate(DiaryEntry.clone(entry, buildEntry()));
                } else {
                    addDiaryQuery.mutate(new DiaryEntry(buildEntry()));
                }

                // if closeFn is defined, close the modal (this form does not have to be displayed in one)
                if (closeFn) {
                    closeFn();
                }
            }}
        >
            {formik => (
                <Form>
                    <Stack spacing={2}>
                        <FormControlLabel
                            control={
                                <Switch
                                    checked={isCustom}
                                    onChange={(e) => setIsCustom(e.target.checked)}
                                />
                            }
                            label={t('nutrition.customEntry')}
                        />

                        {isCustom ? (
                            <>
                                <TextField
                                    fullWidth
                                    label={t('nutrition.customNameLabel')}
                                    {...formik.getFieldProps('customName')}
                                />
                                <TextField
                                    fullWidth
                                    type="number"
                                    label={t('nutrition.energy')}
                                    error={formik.touched.customEnergy && Boolean(formik.errors.customEnergy)}
                                    helperText={formik.touched.customEnergy && formik.errors.customEnergy}
                                    {...formik.getFieldProps('customEnergy')}
                                />
                                <TextField
                                    fullWidth
                                    type="number"
                                    label={t('nutrition.protein')}
                                    {...formik.getFieldProps('customProtein')}
                                />
                                <TextField
                                    fullWidth
                                    type="number"
                                    label={t('nutrition.carbohydrates')}
                                    {...formik.getFieldProps('customCarbohydrates')}
                                />
                                <TextField
                                    fullWidth
                                    type="number"
                                    label={t('nutrition.fat')}
                                    {...formik.getFieldProps('customFat')}
                                />
                            </>
                        ) : (
                            <>
                                <IngredientAutocompleter
                                    callback={(value: Ingredient | null) => {
                                        formik.setFieldTouched('ingredient', true);
                                        formik.setFieldValue('ingredient', value?.id ?? null);
                                        setWeightUnits(value?.weightUnits ?? []);
                                        setSelectedUnit(null);
                                    }}
                                />
                                {formik.touched.ingredient && formik.errors.ingredient && (
                                    <div style={{ color: 'crimson', fontSize: '0.7rem', marginLeft: '12px' }}>
                                        {formik.errors.ingredient}
                                    </div>
                                )}
                                <TextField
                                    fullWidth
                                    id="amount"
                                    label={'amount'}
                                    slotProps={{
                                        input: {
                                            endAdornment: (
                                                <InputAdornment position="end">
                                                    {weightUnits.length > 0 ? (
                                                        <Select
                                                            variant="standard"
                                                            disableUnderline
                                                            value={selectedUnit?.id?.toString() ?? GRAM_UNIT_VALUE}
                                                            onChange={(e) => handleUnitChange(e.target.value)}
                                                        >
                                                            <MenuItem value={GRAM_UNIT_VALUE}>
                                                                {t('nutrition.gramShort')}
                                                            </MenuItem>
                                                            {weightUnits.map(unit => (
                                                                <MenuItem key={unit.id} value={unit.id.toString()}>
                                                                    {unit.name} ({unit.grams}g)
                                                                </MenuItem>
                                                            ))}
                                                        </Select>
                                                    ) : (
                                                        t('nutrition.gramShort')
                                                    )}
                                                </InputAdornment>
                                            )
                                        }
                                    }}
                                    error={formik.touched.amount && Boolean(formik.errors.amount)}
                                    helperText={formik.touched.amount && formik.errors.amount}
                                    {...formik.getFieldProps('amount')}
                                />
                            </>
                        )}

                        {mealObjs.length > 0 && <Autocomplete
                            value={selectedMeal}
                            options={mealObjs.map(e => e.id)}
                            getOptionLabel={option => mealObjs.find(e => e.id === option)!.displayName!}
                            onChange={(event, newValue) => setSelectedMeal(newValue)}
                            renderInput={params => (
                                <TextField
                                    label={t("nutrition.meal")}
                                    value={selectedMeal}
                                    {...params}
                                />
                            )}
                        />}
                        <LocalizationProvider dateAdapter={AdapterLuxon} adapterLocale={i18n.language}>

                            <DateTimePicker
                                format="yyyy-MM-dd HH:mm"
                                label={t('date')}
                                value={dateValue}
                                disableFuture={true}
                                onChange={(newValue) => {
                                    formik.setFieldValue('datetime', newValue?.toJSDate());

                                    setDateValue(newValue);
                                }}
                                shouldDisableDate={(date) => {

                                    // Allow the date of the current weight entry, since we are editing it
                                    // @ts-ignore - date is a Luxon DateTime!
                                    if (entry && dateToYYYYMMDD(entry.datetime) === dateToYYYYMMDD(date.toJSDate())) {
                                        return false;
                                    }

                                    // all other dates are allowed
                                    return false;
                                }}
                            />
                        </LocalizationProvider>
                        <Stack direction="row" spacing={2} sx={{ justifyContent: "end" }}>
                            {closeFn !== undefined
                                && <Button color="primary" variant="outlined" onClick={() => closeFn()}>
                                    {t('close')}
                                </Button>}
                            <Button color="primary" variant="contained" type="submit">
                                {t('submit')}
                            </Button>
                        </Stack>
                    </Stack>
                </Form>
            )}
        </Formik>)
    );
};
