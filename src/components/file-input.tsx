import * as React from "react";

type FileInputProps = Omit<React.ComponentProps<"input">, "type" | "className" | "onClick">;

const ANDROID_CHOOSER_TYPE = "application/x-medialane-upload";

function useAndroid(): boolean {
  const [android, setAndroid] = React.useState(false);
  React.useEffect(() => {
    setAndroid(/Android/i.test(navigator.userAgent));
  }, []);
  return android;
}

const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(({ accept, ...props }, ref) => {
  const android = useAndroid();
  return (
    <input
      ref={ref}
      type="file"
      className="hidden"
      accept={accept && android ? `${accept},${ANDROID_CHOOSER_TYPE}` : accept}
      onClick={(event) => {
        event.currentTarget.value = "";
      }}
      {...props}
    />
  );
});
FileInput.displayName = "FileInput";

export { FileInput };
export type { FileInputProps };
