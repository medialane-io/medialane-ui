import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { DEFAULT_LICENSE, withLicenseType, type LicenseTerms } from "../utils/license-terms.js";
import { LicenseFields } from "./license-fields.js";

afterEach(cleanup);

test("a license sets the terms it defines and keeps the rest", () => {
  const terms: LicenseTerms = { ...DEFAULT_LICENSE, geographicScope: "Europe", aiPolicy: "Not Allowed" };
  expect(withLicenseType(terms, "All Rights Reserved")).toEqual({
    licenseType: "All Rights Reserved", commercialUse: "No", derivatives: "Not Allowed", attribution: "Required",
    geographicScope: "Europe", aiPolicy: "Not Allowed",
  });
});

test("each choice changes only its own term", () => {
  let terms = DEFAULT_LICENSE;
  function Form() {
    const [value, setValue] = useState(DEFAULT_LICENSE);
    terms = value;
    return <LicenseFields value={value} onChange={setValue} />;
  }
  const view = render(<Form />);
  fireEvent.click(view.getByText("Not Required"));
  fireEvent.click(view.getByText("Advanced options"));
  fireEvent.click(view.getByText("Training Only"));
  fireEvent.change(view.getByLabelText("Territory"), { target: { value: "Brazil" } });
  expect(terms).toEqual({ ...DEFAULT_LICENSE, attribution: "Not Required", aiPolicy: "Training Only", geographicScope: "Brazil" });
});
