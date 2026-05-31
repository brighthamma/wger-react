import { NutritionalValues } from "@/components/Nutrition/helpers/nutritionalValues";
import { Ingredient } from "@/components/Nutrition/models/Ingredient";
import { NutritionWeightUnit } from "@/components/Nutrition/models/weightUnit";
import i18n from "@/i18n";
import { Adapter } from "@/core/lib/Adapter";
import { numberGramLocale } from "@/core/lib/numbers";

export interface ApiNutritionDiaryType {
    id: number,
    plan: number,
    meal: number | null,
    ingredient: number | null,
    weight_unit: number | null,
    datetime: Date,
    amount: string | null,
    custom_name: string | null,
    custom_energy: number | null,
    custom_protein: string | null,
    custom_carbohydrates: string | null,
    custom_fat: string | null,
}

export type DiaryEntryConstructorParams = {
    id?: number;
    planId: number;
    mealId?: number | null;
    ingredientId?: number | null;
    weightUnitId?: number | null;
    amount?: number | null;
    datetime: Date;
    ingredient?: Ingredient | null;
    weightUnit?: NutritionWeightUnit | null;
    customName?: string | null;
    customEnergy?: number | null;
    customProtein?: number | null;
    customCarbohydrates?: number | null;
    customFat?: number | null;
};

export class DiaryEntry {

    public id?: number | null;
    public planId: number;
    public mealId: number | null;
    public amount: number | null;
    public datetime: Date;

    public ingredientId: number | null;
    public ingredient: Ingredient | null = null;
    public weightUnitId: number | null;
    public weightUnit: NutritionWeightUnit | null = null;

    // Custom (manually entered) entry; ingredient is null in this case
    public customName: string | null;
    public customEnergy: number | null;
    public customProtein: number | null;
    public customCarbohydrates: number | null;
    public customFat: number | null;


    constructor(params: DiaryEntryConstructorParams) {
        this.id = params.id ?? null;
        this.planId = params.planId;
        this.mealId = params.mealId ?? null;
        this.amount = params.amount ?? null;
        this.datetime = params.datetime;

        this.ingredientId = params.ingredientId ?? null;
        if (params.ingredient) {
            this.ingredient = params.ingredient;
            this.ingredientId = params.ingredient.id;
        }

        this.weightUnitId = params.weightUnitId ?? null;
        if (params.weightUnit) {
            this.weightUnit = params.weightUnit;
            this.weightUnitId = params.weightUnit.id;
        }

        this.customName = params.customName ?? null;
        this.customEnergy = params.customEnergy ?? null;
        this.customProtein = params.customProtein ?? null;
        this.customCarbohydrates = params.customCarbohydrates ?? null;
        this.customFat = params.customFat ?? null;
    }

    get isCustom(): boolean {
        return this.ingredientId === null;
    }

    get displayName(): string {
        return this.ingredient?.name ?? this.customName ?? '';
    }

    get amountString(): string {
        if (this.isCustom) {
            return this.customName ?? '';
        }
        if (this.weightUnit) {
            return `${(this.amount ?? 0).toFixed()} × ${this.weightUnit.name}`;
        }
        return numberGramLocale(this.amount ?? 0, i18n.language);
    }

    get nutritionalValues() {
        if (this.isCustom) {
            return new NutritionalValues({
                energy: this.customEnergy ?? 0,
                protein: this.customProtein ?? 0,
                carbohydrates: this.customCarbohydrates ?? 0,
                fat: this.customFat ?? 0,
            });
        }
        if (this.ingredient) {
            return NutritionalValues.fromIngredient(this.ingredient, this.amount ?? 0, this.weightUnit);
        }
        return new NutritionalValues();
    }

    static clone(other: DiaryEntry, overrides?: Partial<DiaryEntryConstructorParams>): DiaryEntry {
        const ingredient = overrides?.ingredient ?? other.ingredient;
        const weightUnit = overrides?.weightUnit ?? other.weightUnit;

        return new DiaryEntry({
            id: overrides?.id ?? (other.id ?? undefined),
            planId: overrides?.planId ?? other.planId,
            mealId: overrides?.mealId ?? other.mealId,
            amount: overrides?.amount ?? other.amount,
            datetime: overrides?.datetime ?? other.datetime,
            ingredientId: ingredient ? ingredient.id : (overrides?.ingredientId ?? other.ingredientId),
            ingredient,
            weightUnitId: weightUnit ? weightUnit.id : (overrides?.weightUnitId ?? other.weightUnitId),
            weightUnit,
            customName: overrides?.customName ?? other.customName,
            customEnergy: overrides?.customEnergy ?? other.customEnergy,
            customProtein: overrides?.customProtein ?? other.customProtein,
            customCarbohydrates: overrides?.customCarbohydrates ?? other.customCarbohydrates,
            customFat: overrides?.customFat ?? other.customFat,
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static fromJson(json: any): DiaryEntry {
        return adapter.fromJson(json);
    }

    toJson() {
        return adapter.toJson(this);
    }
}

class DiaryEntryAdapter implements Adapter<DiaryEntry> {
    fromJson(item: ApiNutritionDiaryType) {
        return new DiaryEntry({
            id: item.id,
            planId: item.plan,
            mealId: item.meal,
            ingredientId: item.ingredient,
            weightUnitId: item.weight_unit,
            amount: item.amount !== null ? parseFloat(item.amount) : null,
            datetime: new Date(item.datetime),
            customName: item.custom_name,
            customEnergy: item.custom_energy,
            customProtein: item.custom_protein !== null ? parseFloat(item.custom_protein) : null,
            customCarbohydrates: item.custom_carbohydrates !== null ? parseFloat(item.custom_carbohydrates) : null,
            customFat: item.custom_fat !== null ? parseFloat(item.custom_fat) : null,
        });
    }

    toJson(item: DiaryEntry) {
        return {
            plan: item.planId,
            meal: item.mealId,
            ingredient: item.ingredientId,

            // eslint-disable-next-line camelcase
            weight_unit: item.weightUnitId,
            amount: item.amount !== null ? item.amount.toString() : null,
            datetime: item.datetime.toISOString(),

            // eslint-disable-next-line camelcase
            custom_name: item.customName,
            // eslint-disable-next-line camelcase
            custom_energy: item.customEnergy,
            // eslint-disable-next-line camelcase
            custom_protein: item.customProtein,
            // eslint-disable-next-line camelcase
            custom_carbohydrates: item.customCarbohydrates,
            // eslint-disable-next-line camelcase
            custom_fat: item.customFat,
        };
    }
}


const adapter = new DiaryEntryAdapter();
