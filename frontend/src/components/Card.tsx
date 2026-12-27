import React from "react";
import { View, type ViewProps } from "react-native";
import { useTheme } from "../context/ThemeContext";

interface CardProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "", style, ...rest }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      className={`rounded-3xl border p-4 ${className}`}
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
