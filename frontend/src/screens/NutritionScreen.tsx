import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Input } from "../components/Input";
import { ImageViewerModal } from "../components/ImageViewerModal";
import { MultiImagePickerBox } from "../components/MultiImagePickerBox";
import { ScreenHeader } from "../components/ScreenHeader";
import { MEAL_TYPES } from "../constants/fitness";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "../services/api";
import { updateProfileRequest } from "../services/auth.service";
import {
  createFood,
  createRecipe,
  deleteFood,
  deleteRecipe,
  fetchFoodsByDate,
  fetchRecipes,
  logRecipeToDate,
  updateFood,
  updateRecipe,
} from "../services/food.service";
import type {
  FoodIngredient,
  FoodLog,
  FoodTotals,
  FoodUnit,
  MealType,
  PickedImage,
  SavedRecipe,
} from "../types";
import { addDays, formatFullDate, formatShortDate, getTodayString } from "../utils/date";

function MacroBar({
  label,
  value,
  goal,
  unit,
  color,
}: {
  label: string;
  value: number;
  goal: number;
  unit: string;
  color: string;
}) {
  const { colors } = useTheme();
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold" style={{ color: colors.text }}>
          {label}
        </Text>
        <Text className="text-xs font-bold" style={{ color }}>
          {value} / {goal} {unit} ({pct}%)
        </Text>
      </View>
      <View
        className="h-2.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: colors.surfaceAlt }}
      >
        <View
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </View>
    </View>
  );
}

type NutritionRouteParams = { date?: string } | undefined;
type Props = {
  navigation: {
    goBack: () => void;
    canGoBack: () => boolean;
  };
  route: {
    name: string;
    params?: NutritionRouteParams;
  };
};
type ActiveTab = "daily" | "recipes";
type FormTarget = "food" | "recipe";

export function NutritionScreen({ navigation, route }: Props) {
  const { user, setUser } = useAuth();
  const { colors } = useTheme();
  const isPushedStack = route.name === "NutritionDetail";

  const [activeTab, setActiveTab] = useState<ActiveTab>("daily");
  const [date, setDate] = useState(route.params?.date || getTodayString());
  const [foods, setFoods] = useState<FoodLog[]>([]);
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [totals, setTotals] = useState<FoodTotals>({
    calories: 0,
    protein: 0,
    fiber: 0,
    count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add/Edit Food or Recipe Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [formTarget, setFormTarget] = useState<FormTarget>("food");
  const [editingFood, setEditingFood] = useState<FoodLog | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<SavedRecipe | null>(null);
  const [alsoSaveAsRecipe, setAlsoSaveAsRecipe] = useState(false);
  const [name, setName] = useState("");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [quantity, setQuantity] = useState("100");
  const [unit, setUnit] = useState<FoodUnit>("g");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [fiber, setFiber] = useState("");
  const [ingredients, setIngredients] = useState<FoodIngredient[]>([]);
  const [ingName, setIngName] = useState("");
  const [ingQty, setIngQty] = useState("");
  const [ingCal, setIngCal] = useState("");
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<PickedImage[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Quick-log servings modal
  const [loggingRecipe, setLoggingRecipe] = useState<SavedRecipe | null>(null);
  const [servings, setServings] = useState("1");
  const [logMealType, setLogMealType] = useState<MealType>("lunch");
  const [loggingLoading, setLoggingLoading] = useState(false);

  // Daily goals modal
  const [goalsModal, setGoalsModal] = useState(false);
  const [goalCal, setGoalCal] = useState(String(user?.dailyCalorieGoal ?? 2200));
  const [goalProt, setGoalProt] = useState(String(user?.dailyProteinGoal ?? 120));
  const [goalFiber, setGoalFiber] = useState(String(user?.dailyFiberGoal ?? 30));
  const [savingGoals, setSavingGoals] = useState(false);
  const [viewer, setViewer] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);

  useEffect(() => {
    if (route.params?.date) {
      setDate(route.params.date);
      setActiveTab("daily");
    }
  }, [route.params?.date]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const [foodRes, recipeList] = await Promise.all([
          fetchFoodsByDate(date),
          fetchRecipes(),
        ]);
        setFoods(foodRes.foods);
        setTotals(foodRes.totals);
        setRecipes(recipeList);
      } catch (err) {
        Alert.alert("Error", getApiErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [date]
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const resetFormFields = () => {
    setName("");
    setMealType("lunch");
    setQuantity("100");
    setUnit("g");
    setCalories("");
    setProtein("");
    setFiber("");
    setIngredients([]);
    setIngName("");
    setIngQty("");
    setIngCal("");
    setExistingImageUrls([]);
    setNewImages([]);
    setNote("");
    setAlsoSaveAsRecipe(false);
  };

  const openAddFoodModal = () => {
    setFormTarget("food");
    setEditingFood(null);
    setEditingRecipe(null);
    resetFormFields();
    setModalVisible(true);
  };

  const openAddRecipeModal = () => {
    setFormTarget("recipe");
    setEditingFood(null);
    setEditingRecipe(null);
    resetFormFields();
    setModalVisible(true);
  };

  const openEditFoodModal = (item: FoodLog) => {
    setFormTarget("food");
    setEditingFood(item);
    setEditingRecipe(null);
    setName(item.name);
    setMealType(item.mealType);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setCalories(String(item.calories));
    setProtein(String(item.protein));
    setFiber(String(item.fiber));
    setIngredients(item.ingredients || []);
    setIngName("");
    setIngQty("");
    setIngCal("");
    setExistingImageUrls(item.images || []);
    setNewImages([]);
    setNote(item.note || "");
    setAlsoSaveAsRecipe(false);
    setModalVisible(true);
  };

  const openEditRecipeModal = (item: SavedRecipe) => {
    setFormTarget("recipe");
    setEditingFood(null);
    setEditingRecipe(item);
    setName(item.name);
    setMealType(item.mealType);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setCalories(String(item.calories));
    setProtein(String(item.protein));
    setFiber(String(item.fiber));
    setIngredients(item.ingredients || []);
    setIngName("");
    setIngQty("");
    setIngCal("");
    setExistingImageUrls(item.images || []);
    setNewImages([]);
    setNote(item.note || "");
    setAlsoSaveAsRecipe(false);
    setModalVisible(true);
  };

  const handleAddIngredient = () => {
    if (!ingName.trim()) {
      Alert.alert("Missing ingredient", "Enter an ingredient name.");
      return;
    }
    const calNum = ingCal.trim() ? Number(ingCal) : 0;
    if (!Number.isFinite(calNum) || calNum < 0) {
      Alert.alert("Invalid calories", "Enter a valid number for ingredient calories.");
      return;
    }
    setIngredients((prev) => [
      ...prev,
      { name: ingName.trim(), quantity: ingQty.trim(), calories: calNum },
    ]);
    setIngName("");
    setIngQty("");
    setIngCal("");
  };

  const ingredientsTotalCal = ingredients.reduce((sum, ing) => sum + (ing.calories || 0), 0);

  const handleSaveForm = async () => {
    if (!name.trim()) {
      Alert.alert("Missing name", "Enter a food or recipe name.");
      return;
    }
    if (existingImageUrls.length + newImages.length > 4) {
      Alert.alert("Too many images", "Maximum 4 recipe images allowed.");
      return;
    }
    const qNum = Number(quantity);
    const cNum = calories.trim() ? Number(calories) : ingredientsTotalCal;
    const pNum = protein.trim() ? Number(protein) : 0;
    const fNum = fiber.trim() ? Number(fiber) : 0;
    if (
      !Number.isFinite(qNum) ||
      !Number.isFinite(cNum) ||
      !Number.isFinite(pNum) ||
      !Number.isFinite(fNum)
    ) {
      Alert.alert("Invalid numbers", "Quantity, calories, protein, and fiber must be numbers.");
      return;
    }

    setSaving(true);
    try {
      const common = {
        name: name.trim(),
        mealType,
        quantity: qNum,
        unit,
        calories: cNum,
        protein: pNum,
        fiber: fNum,
        ingredients,
        keepImageUrls: existingImageUrls,
        newImages,
        note: note.trim(),
      };

      if (formTarget === "recipe") {
        if (editingRecipe) {
          await updateRecipe(editingRecipe.id, common);
        } else {
          await createRecipe(common);
        }
      } else if (editingFood) {
        await updateFood(editingFood.id, { ...common, date });
      } else {
        await createFood({ ...common, date });
        if (alsoSaveAsRecipe) {
          await createRecipe(common);
        }
      }

      setModalVisible(false);
      await loadData(false);
    } catch (err) {
      Alert.alert("Save failed", getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmLogRecipe = async () => {
    if (!loggingRecipe) return;
    const factor = Number(servings);
    if (!Number.isFinite(factor) || factor <= 0) {
      Alert.alert("Invalid servings", "Enter a servings multiplier greater than 0.");
      return;
    }
    setLoggingLoading(true);
    try {
      await logRecipeToDate(loggingRecipe.id, {
        date,
        mealType: logMealType,
        servings: factor,
      });
      setLoggingRecipe(null);
      setActiveTab("daily");
      await loadData(false);
      Alert.alert(
        "Logged!",
        `Added ${loggingRecipe.name} (${factor}×) to ${formatShortDate(date)}.`
      );
    } catch (err) {
      Alert.alert("Log failed", getApiErrorMessage(err));
    } finally {
      setLoggingLoading(false);
    }
  };

  const handleDeleteFood = (item: FoodLog) => {
    Alert.alert("Delete Food Log", `Remove "${item.name}" from ${formatShortDate(date)}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteFood(item.id);
            await loadData(false);
          } catch (err) {
            Alert.alert("Delete failed", getApiErrorMessage(err));
          }
        },
      },
    ]);
  };

  const handleDeleteRecipe = (item: SavedRecipe) => {
    Alert.alert(
      "Delete Saved Recipe",
      `Remove "${item.name}" permanently from your recipe library?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteRecipe(item.id);
              await loadData(false);
            } catch (err) {
              Alert.alert("Delete failed", getApiErrorMessage(err));
            }
          },
        },
      ]
    );
  };

  const handleSaveGoals = async () => {
    setSavingGoals(true);
    try {
      const updated = await updateProfileRequest({
        dailyCalorieGoal: Number(goalCal) || 2200,
        dailyProteinGoal: Number(goalProt) || 120,
        dailyFiberGoal: Number(goalFiber) || 30,
      });
      setUser(updated);
      setGoalsModal(false);
    } catch (err) {
      Alert.alert("Update failed", getApiErrorMessage(err));
    } finally {
      setSavingGoals(false);
    }
  };

  const calGoal = user?.dailyCalorieGoal ?? 2200;
  const protGoal = user?.dailyProteinGoal ?? 120;
  const fiberGoal = user?.dailyFiberGoal ?? 30;

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#10b981"
          />
        }
      >
        <ScreenHeader
          title="Nutrition"
          subtitle="Daily logs & reusable recipe library"
          showBack={isPushedStack && navigation.canGoBack()}
          onBack={() => navigation.goBack()}
          rightSlot={
            <TouchableOpacity
              onPress={activeTab === "recipes" ? openAddRecipeModal : openAddFoodModal}
              activeOpacity={0.85}
              className="h-10 flex-row items-center gap-1 rounded-full bg-emerald-500 px-3.5"
            >
              <Ionicons name="add" size={18} color="#ffffff" />
              <Text className="text-xs font-bold text-white">
                {activeTab === "recipes" ? "Recipe" : "Log"}
              </Text>
            </TouchableOpacity>
          }
        />

        {/* Segmented Tab Switcher */}
        <View
          className="flex-row rounded-2xl border p-1"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
          {(
            [
              { key: "daily", label: `Daily Log (${totals.count})`, icon: "today-outline" },
              { key: "recipes", label: `Saved Recipes (${recipes.length})`, icon: "book-outline" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.85}
                className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5"
                style={{ backgroundColor: active ? "#10b981" : "transparent" }}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? "#ffffff" : colors.textMuted}
                />
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? "#ffffff" : colors.textMuted }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTab === "daily" ? (
          <>
            {/* Date Selector */}
            <Card className="flex-row items-center justify-between py-3">
              <TouchableOpacity
                onPress={() => setDate((d) => addDays(d, -1))}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.surfaceAlt }}
              >
                <Ionicons name="chevron-back" size={18} color={colors.text} />
              </TouchableOpacity>
              <View className="items-center">
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  {date === getTodayString() ? "Today" : formatFullDate(date)}
                </Text>
                <Text className="text-[11px]" style={{ color: colors.textMuted }}>
                  {formatFullDate(date)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setDate((d) => addDays(d, 1))}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.surfaceAlt }}
              >
                <Ionicons name="chevron-forward" size={18} color={colors.text} />
              </TouchableOpacity>
            </Card>

            {/* Daily Macro Summary */}
            <Card className="gap-3.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  Daily Macros
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setGoalCal(String(calGoal));
                    setGoalProt(String(protGoal));
                    setGoalFiber(String(fiberGoal));
                    setGoalsModal(true);
                  }}
                  className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                  style={{ backgroundColor: colors.surfaceAlt }}
                >
                  <Ionicons name="settings-outline" size={13} color={colors.accent} />
                  <Text className="text-[11px] font-semibold" style={{ color: colors.accent }}>
                    Goals
                  </Text>
                </TouchableOpacity>
              </View>

              <MacroBar label="Calories" value={totals.calories} goal={calGoal} unit="kcal" color="#f59e0b" />
              <MacroBar label="Protein" value={totals.protein} goal={protGoal} unit="g" color="#10b981" />
              <MacroBar label="Fiber" value={totals.fiber} goal={fiberGoal} unit="g" color="#6366f1" />
            </Card>

            {/* Quick Pick from Saved Recipes */}
            {recipes.length > 0 ? (
              <View className="gap-2">
                <View className="flex-row items-center justify-between px-1">
                  <Text className="text-xs font-bold uppercase tracking-wide" style={{ color: colors.textMuted }}>
                    Quick Log from Saved Recipes
                  </Text>
                  <TouchableOpacity onPress={() => setActiveTab("recipes")}>
                    <Text className="text-xs font-semibold text-emerald-500">Manage</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 10 }}
                >
                  {recipes.map((recipe) => (
                    <TouchableOpacity
                      key={recipe.id}
                      activeOpacity={0.85}
                      onPress={() => {
                        setLoggingRecipe(recipe);
                        setServings("1");
                        setLogMealType(recipe.mealType);
                      }}
                      className="w-40 rounded-2xl border p-3"
                      style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    >
                      <Text className="text-xs font-bold" style={{ color: colors.text }} numberOfLines={1}>
                        {recipe.name}
                      </Text>
                      <Text className="mt-0.5 text-[10px]" style={{ color: colors.textMuted }}>
                        {recipe.calories} kcal • {recipe.protein}g P
                      </Text>
                      <View className="mt-2 flex-row items-center gap-1 self-start rounded-full bg-emerald-500/15 px-2.5 py-1">
                        <Ionicons name="add-circle" size={12} color="#10b981" />
                        <Text className="text-[10px] font-bold text-emerald-500">
                          Log to {formatShortDate(date)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {loading ? (
              <View className="items-center py-10">
                <ActivityIndicator color="#10b981" size="large" />
              </View>
            ) : foods.length === 0 ? (
              <Card className="items-center gap-3 py-8">
                <Ionicons name="nutrition-outline" size={34} color={colors.textSubtle} />
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  No foods logged for this day
                </Text>
                <Text className="px-4 text-center text-xs" style={{ color: colors.textMuted }}>
                  Log a saved recipe in one tap, or add a custom meal with ingredients and photos.
                </Text>
                <View className="flex-row gap-2.5">
                  <Button title="Log Food" icon="add-circle-outline" onPress={openAddFoodModal} />
                  {recipes.length > 0 ? (
                    <Button
                      title="Pick Recipe"
                      variant="secondary"
                      icon="book-outline"
                      onPress={() => setActiveTab("recipes")}
                    />
                  ) : null}
                </View>
              </Card>
            ) : (
              <View className="gap-3">
                {foods.map((item) => {
                  const meal = MEAL_TYPES.find((m) => m.key === item.mealType) ?? MEAL_TYPES[1];
                  return (
                    <Card key={item.id} className="gap-3">
                      <View className="flex-row items-start justify-between gap-2">
                        <View className="flex-1">
                          <View className="flex-row items-center gap-2">
                            <View
                              className="flex-row items-center gap-1 rounded-full px-2.5 py-0.5"
                              style={{ backgroundColor: meal.color + "22" }}
                            >
                              <Ionicons name={meal.icon} size={11} color={meal.color} />
                              <Text className="text-[10px] font-bold" style={{ color: meal.color }}>
                                {meal.label}
                              </Text>
                            </View>
                            <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                              {item.quantity} {item.unit}
                            </Text>
                          </View>
                          <Text className="mt-1 text-base font-bold" style={{ color: colors.text }}>
                            {item.name}
                          </Text>
                        </View>
                        <View className="flex-row gap-1.5">
                          <TouchableOpacity
                            onPress={() => openEditFoodModal(item)}
                            className="h-8 w-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: colors.surfaceAlt }}
                          >
                            <Ionicons name="create-outline" size={16} color={colors.text} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteFood(item)}
                            className="h-8 w-8 items-center justify-center rounded-full bg-rose-500/15"
                          >
                            <Ionicons name="trash-outline" size={16} color="#f43f5e" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View className="flex-row gap-2">
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#f59e0b" }}>
                            {item.calories}
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>kcal</Text>
                        </View>
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#10b981" }}>
                            {item.protein} g
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>Protein</Text>
                        </View>
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#6366f1" }}>
                            {item.fiber} g
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>Fiber</Text>
                        </View>
                      </View>

                      {item.ingredients && item.ingredients.length > 0 ? (
                        <View
                          className="gap-1.5 rounded-2xl border p-3"
                          style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
                        >
                          <Text className="text-[11px] font-bold uppercase tracking-wide" style={{ color: colors.textMuted }}>
                            Ingredients ({item.ingredients.length})
                          </Text>
                          {item.ingredients.map((ing, idx) => (
                            <View key={`${ing.name}-${idx}`} className="flex-row items-center justify-between">
                              <Text className="flex-1 text-xs" style={{ color: colors.text }}>
                                • {ing.name}
                                {ing.quantity ? ` (${ing.quantity})` : ""}
                              </Text>
                              <Text className="text-xs font-semibold" style={{ color: "#f59e0b" }}>
                                {ing.calories} kcal
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {item.images && item.images.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                          {item.images.map((url, idx) => (
                            <TouchableOpacity
                              key={`${item.id}-${idx}`}
                              activeOpacity={0.9}
                              onPress={() =>
                                setViewer({ images: item.images, index: idx, title: item.name })
                              }
                              className="relative"
                            >
                              <Image source={{ uri: url }} className="h-24 w-24 rounded-2xl" resizeMode="cover" />
                              <View className="absolute bottom-1 left-1 rounded-full bg-black/65 px-1.5 py-0.5">
                                <Text className="text-[9px] font-bold text-white">
                                  {idx + 1}/{item.images.length}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      ) : null}

                      {item.note ? (
                        <Text className="text-xs" style={{ color: colors.textMuted }}>{item.note}</Text>
                      ) : null}
                    </Card>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          /* Saved Recipes Library Tab */
          <>
            <Card className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-emerald-500/15">
                <Ionicons name="book" size={20} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  Constant Recipe Library
                </Text>
                <Text className="text-xs" style={{ color: colors.textMuted }}>
                  Save meals once and log them to any day in one tap.
                </Text>
              </View>
            </Card>

            {recipes.length === 0 ? (
              <Card className="items-center gap-3 py-8">
                <Ionicons name="restaurant-outline" size={34} color={colors.textSubtle} />
                <Text className="text-base font-bold" style={{ color: colors.text }}>
                  No saved recipes yet
                </Text>
                <Text className="px-4 text-center text-xs" style={{ color: colors.textMuted }}>
                  Add your go-to breakfast, protein shake, or lunch bowl once — reuse it every day.
                </Text>
                <Button title="Create Recipe" icon="add-circle-outline" onPress={openAddRecipeModal} />
              </Card>
            ) : (
              <View className="gap-3">
                {recipes.map((recipe) => {
                  const meal = MEAL_TYPES.find((m) => m.key === recipe.mealType) ?? MEAL_TYPES[1];
                  return (
                    <Card key={recipe.id} className="gap-3">
                      <View className="flex-row items-start justify-between gap-2">
                        <View className="flex-1">
                          <View className="flex-row items-center gap-2">
                            <View
                              className="flex-row items-center gap-1 rounded-full px-2.5 py-0.5"
                              style={{ backgroundColor: meal.color + "22" }}
                            >
                              <Ionicons name={meal.icon} size={11} color={meal.color} />
                              <Text className="text-[10px] font-bold" style={{ color: meal.color }}>
                                {meal.label}
                              </Text>
                            </View>
                            <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                              {recipe.quantity} {recipe.unit}
                            </Text>
                          </View>
                          <Text className="mt-1 text-base font-bold" style={{ color: colors.text }}>
                            {recipe.name}
                          </Text>
                        </View>
                        <View className="flex-row gap-1.5">
                          <TouchableOpacity
                            onPress={() => openEditRecipeModal(recipe)}
                            className="h-8 w-8 items-center justify-center rounded-full"
                            style={{ backgroundColor: colors.surfaceAlt }}
                          >
                            <Ionicons name="create-outline" size={16} color={colors.text} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteRecipe(recipe)}
                            className="h-8 w-8 items-center justify-center rounded-full bg-rose-500/15"
                          >
                            <Ionicons name="trash-outline" size={16} color="#f43f5e" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View className="flex-row gap-2">
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#f59e0b" }}>
                            {recipe.calories}
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>kcal</Text>
                        </View>
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#10b981" }}>
                            {recipe.protein} g
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>Protein</Text>
                        </View>
                        <View className="flex-1 items-center rounded-xl py-1.5" style={{ backgroundColor: colors.surfaceAlt }}>
                          <Text className="text-xs font-bold" style={{ color: "#6366f1" }}>
                            {recipe.fiber} g
                          </Text>
                          <Text className="text-[10px]" style={{ color: colors.textMuted }}>Fiber</Text>
                        </View>
                      </View>

                      {recipe.ingredients && recipe.ingredients.length > 0 ? (
                        <Text className="text-xs" style={{ color: colors.textMuted }}>
                          {recipe.ingredients.map((i) => i.name).join(" • ")}
                        </Text>
                      ) : null}

                      {recipe.images && recipe.images.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                          {recipe.images.map((url, idx) => (
                            <TouchableOpacity
                              key={`${recipe.id}-${idx}`}
                              activeOpacity={0.9}
                              onPress={() =>
                                setViewer({ images: recipe.images, index: idx, title: recipe.name })
                              }
                            >
                              <Image
                                source={{ uri: url }}
                                className="h-20 w-20 rounded-2xl"
                                resizeMode="cover"
                              />
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      ) : null}

                      <Button
                        title={`Log to ${formatShortDate(date)}`}
                        icon="add-circle-outline"
                        onPress={() => {
                          setLoggingRecipe(recipe);
                          setServings("1");
                          setLogMealType(recipe.mealType);
                        }}
                      />
                    </Card>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Quick Log Recipe Servings Modal */}
      <Modal visible={Boolean(loggingRecipe)} animationType="fade" transparent>
        <View className="flex-1 items-center justify-center bg-black/60 p-5">
          <Card className="w-full gap-4 p-5">
            <Text className="text-lg font-bold" style={{ color: colors.text }}>
              Log "{loggingRecipe?.name}"
            </Text>
            <Text className="text-xs" style={{ color: colors.textMuted }}>
              Logging to {formatFullDate(date)}
            </Text>

            <View className="flex-row gap-2">
              {["0.5", "1", "1.5", "2"].map((mult) => {
                const active = servings === mult;
                return (
                  <TouchableOpacity
                    key={mult}
                    onPress={() => setServings(mult)}
                    className="flex-1 items-center rounded-xl border py-2.5"
                    style={{
                      backgroundColor: active ? "#10b981" : colors.surfaceAlt,
                      borderColor: active ? "#10b981" : colors.border,
                    }}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{ color: active ? "#ffffff" : colors.text }}
                    >
                      {mult}×
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label="Custom Servings"
              keyboardType="decimal-pad"
              value={servings}
              onChangeText={setServings}
            />

            <View className="flex-row flex-wrap gap-2">
              {MEAL_TYPES.map((m) => {
                const active = logMealType === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setLogMealType(m.key)}
                    className="rounded-full border px-3 py-1.5"
                    style={{
                      backgroundColor: active ? m.color : colors.surfaceAlt,
                      borderColor: active ? m.color : colors.border,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? "#ffffff" : colors.text }}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {loggingRecipe ? (
              <View className="rounded-2xl p-3" style={{ backgroundColor: colors.surfaceAlt }}>
                <Text className="text-xs font-semibold" style={{ color: colors.text }}>
                  Preview:{" "}
                  <Text style={{ color: "#f59e0b" }}>
                    {Math.round(loggingRecipe.calories * (Number(servings) || 1))} kcal
                  </Text>{" "}
                  •{" "}
                  <Text style={{ color: "#10b981" }}>
                    {Number((loggingRecipe.protein * (Number(servings) || 1)).toFixed(1))}g P
                  </Text>{" "}
                  •{" "}
                  <Text style={{ color: "#6366f1" }}>
                    {Number((loggingRecipe.fiber * (Number(servings) || 1)).toFixed(1))}g Fiber
                  </Text>
                </Text>
              </View>
            ) : null}

            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setLoggingRecipe(null)}
                className="flex-1"
              />
              <Button
                title="Log Now"
                loading={loggingLoading}
                onPress={handleConfirmLogRecipe}
                className="flex-1"
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* Add / Edit Food or Recipe Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/60"
        >
          <View
            className="max-h-[92%] rounded-t-3xl border-t p-5"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 14, paddingBottom: 16 }}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-lg font-bold" style={{ color: colors.text }}>
                  {formTarget === "recipe"
                    ? editingRecipe
                      ? "Edit Saved Recipe"
                      : "Create Saved Recipe"
                    : editingFood
                    ? "Edit Daily Food"
                    : "Log Custom Food"}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-circle" size={26} color={colors.textSubtle} />
                </TouchableOpacity>
              </View>

              <Input
                label="Food / Recipe Name"
                placeholder="e.g. Grilled Chicken Bowl"
                value={name}
                onChangeText={setName}
              />

              <View className="gap-1.5">
                <Text className="text-xs font-semibold uppercase" style={{ color: colors.textMuted }}>
                  Meal Type
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {MEAL_TYPES.map((m) => {
                    const active = mealType === m.key;
                    return (
                      <TouchableOpacity
                        key={m.key}
                        onPress={() => setMealType(m.key)}
                        className="rounded-full border px-3 py-1.5"
                        style={{
                          backgroundColor: active ? m.color : colors.surfaceAlt,
                          borderColor: active ? m.color : colors.border,
                        }}
                      >
                        <Text
                          className="text-xs font-semibold"
                          style={{ color: active ? "#ffffff" : colors.text }}
                        >
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View className="flex-row items-end gap-3">
                <View className="flex-1">
                  <Input
                    label="Quantity"
                    keyboardType="decimal-pad"
                    value={quantity}
                    onChangeText={setQuantity}
                  />
                </View>
                <View className="flex-row gap-2">
                  {(["g", "ml"] as const).map((u) => {
                    const active = unit === u;
                    return (
                      <TouchableOpacity
                        key={u}
                        onPress={() => setUnit(u)}
                        className="h-12 w-14 items-center justify-center rounded-2xl border"
                        style={{
                          backgroundColor: active ? "#10b981" : colors.surfaceAlt,
                          borderColor: active ? "#10b981" : colors.border,
                        }}
                      >
                        <Text
                          className="text-sm font-bold"
                          style={{ color: active ? "#ffffff" : colors.textMuted }}
                        >
                          {u}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Ingredients & Calories */}
              <View
                className="gap-2.5 rounded-2xl border p-3"
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-bold uppercase tracking-wide" style={{ color: colors.textMuted }}>
                    Ingredients & Calories
                  </Text>
                  {ingredients.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setCalories(String(Math.round(ingredientsTotalCal)))}
                      className="rounded-full bg-amber-500/20 px-2.5 py-0.5"
                    >
                      <Text className="text-[10px] font-bold text-amber-500">
                        Use sum ({Math.round(ingredientsTotalCal)} kcal)
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View className="flex-row items-center gap-2">
                  <TextInput
                    placeholder="Ingredient"
                    placeholderTextColor={colors.textSubtle}
                    value={ingName}
                    onChangeText={setIngName}
                    className="h-10 flex-[2] rounded-xl border px-2.5 text-xs"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }}
                  />
                  <TextInput
                    placeholder="Qty"
                    placeholderTextColor={colors.textSubtle}
                    value={ingQty}
                    onChangeText={setIngQty}
                    className="h-10 flex-1 rounded-xl border px-2 text-xs"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }}
                  />
                  <TextInput
                    placeholder="kcal"
                    placeholderTextColor={colors.textSubtle}
                    keyboardType="decimal-pad"
                    value={ingCal}
                    onChangeText={setIngCal}
                    className="h-10 flex-1 rounded-xl border px-2 text-xs"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }}
                  />
                  <TouchableOpacity
                    onPress={handleAddIngredient}
                    className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500"
                  >
                    <Ionicons name="add" size={20} color="#ffffff" />
                  </TouchableOpacity>
                </View>

                {ingredients.length > 0 ? (
                  <View className="gap-1.5">
                    {ingredients.map((ing, idx) => (
                      <View
                        key={`${ing.name}-${idx}`}
                        className="flex-row items-center justify-between rounded-xl px-2.5 py-2"
                        style={{ backgroundColor: colors.surface }}
                      >
                        <Text className="flex-1 text-xs font-medium" style={{ color: colors.text }}>
                          {ing.name}
                          {ing.quantity ? ` (${ing.quantity})` : ""}
                        </Text>
                        <Text className="mr-2 text-xs font-bold text-amber-500">
                          {ing.calories} kcal
                        </Text>
                        <TouchableOpacity
                          onPress={() =>
                            setIngredients((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Ionicons name="close-circle" size={18} color="#f43f5e" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>

              <View className="flex-row gap-2.5">
                <View className="flex-1">
                  <Input
                    label="Total kcal"
                    placeholder={ingredientsTotalCal > 0 ? String(ingredientsTotalCal) : "kcal"}
                    keyboardType="decimal-pad"
                    value={calories}
                    onChangeText={setCalories}
                  />
                </View>
                <View className="flex-1">
                  <Input
                    label="Protein (g)"
                    placeholder="g"
                    keyboardType="decimal-pad"
                    value={protein}
                    onChangeText={setProtein}
                  />
                </View>
                <View className="flex-1">
                  <Input
                    label="Fiber (g)"
                    placeholder="g"
                    keyboardType="decimal-pad"
                    value={fiber}
                    onChangeText={setFiber}
                  />
                </View>
              </View>

              <MultiImagePickerBox
                label="Recipe Images (0 to 4)"
                maxImages={4}
                existingUrls={existingImageUrls}
                newImages={newImages}
                onRemoveExisting={(url) =>
                  setExistingImageUrls((prev) => prev.filter((item) => item !== url))
                }
                onAddNew={(img) => setNewImages((prev) => [...prev, img])}
                onRemoveNew={(idx) =>
                  setNewImages((prev) => prev.filter((_, i) => i !== idx))
                }
              />

              <Input
                label="Note (optional)"
                placeholder="Preparation steps, brand, etc."
                value={note}
                onChangeText={setNote}
              />

              {formTarget === "food" && !editingFood ? (
                <View
                  className="flex-row items-center justify-between rounded-2xl border px-3.5 py-2.5"
                  style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-xs font-bold" style={{ color: colors.text }}>
                      Also save to Saved Recipes
                    </Text>
                    <Text className="text-[10px]" style={{ color: colors.textMuted }}>
                      Reuse this meal any day without re-typing
                    </Text>
                  </View>
                  <Switch
                    value={alsoSaveAsRecipe}
                    onValueChange={setAlsoSaveAsRecipe}
                    trackColor={{ false: "#cbd5e1", true: "#10b981" }}
                    thumbColor="#ffffff"
                  />
                </View>
              ) : null}

              <Button
                title={
                  formTarget === "recipe"
                    ? editingRecipe
                      ? "Save Recipe"
                      : "Create Recipe"
                    : editingFood
                    ? "Save Changes"
                    : "Add Food"
                }
                loading={saving}
                onPress={handleSaveForm}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Goals Modal */}
      <Modal visible={goalsModal} animationType="fade" transparent>
        <View className="flex-1 items-center justify-center bg-black/60 p-5">
          <Card className="w-full gap-4 p-5">
            <Text className="text-lg font-bold" style={{ color: colors.text }}>
              Daily Macro Goals
            </Text>
            <Input
              label="Calories Goal (kcal)"
              keyboardType="number-pad"
              value={goalCal}
              onChangeText={setGoalCal}
            />
            <Input
              label="Protein Goal (g)"
              keyboardType="number-pad"
              value={goalProt}
              onChangeText={setGoalProt}
            />
            <Input
              label="Fiber Goal (g)"
              keyboardType="number-pad"
              value={goalFiber}
              onChangeText={setGoalFiber}
            />
            <View className="flex-row gap-3">
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setGoalsModal(false)}
                className="flex-1"
              />
              <Button
                title="Save"
                loading={savingGoals}
                onPress={handleSaveGoals}
                className="flex-1"
              />
            </View>
          </Card>
        </View>
      </Modal>

      <ImageViewerModal
        visible={Boolean(viewer)}
        images={viewer?.images || []}
        initialIndex={viewer?.index || 0}
        title={viewer?.title}
        onClose={() => setViewer(null)}
      />
    </SafeAreaView>
  );
}
