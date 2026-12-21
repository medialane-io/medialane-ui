import * as React from "react";

type FileInputProps = Omit<React.ComponentProps<"input">, "type" | "className" | "onClick">;

const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>((props, ref) => (
  <input
    ref={ref}
    type="file"
    className="hidden"
    onClick={(event) => {
      event.currentTarget.value = "";
    }}
    {...props}
  />
));
FileInput.displayName = "FileInput";

export { FileInput };
export type { FileInputProps };
