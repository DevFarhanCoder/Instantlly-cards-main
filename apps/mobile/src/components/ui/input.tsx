import React from "react";
import { TextInput, TextInputProps } from "react-native";
import { cn } from "../../lib/utils";

export interface InputProps extends TextInputProps {
  className?: string;
}

const Input = React.forwardRef<TextInput, InputProps>(
  ({ className, placeholderTextColor = "#6a7181", ...props }, ref) => {
    return (
      <TextInput
        ref={ref}
        className={cn(
          "h-12 w-full rounded-xl border border-input bg-card px-4 py-2 text-base text-foreground",
          className
        )}
        placeholderTextColor={placeholderTextColor}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

export { Input };
