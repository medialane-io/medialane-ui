import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { IPTypeDetails, IPTypeFields, IPTypeLinks, uniqueFields, type MetadataField } from "./ip-type-fields.js";

afterEach(() => cleanup());

test("audio asks for its links and a photo for none", () => {
  const view = render(<IPTypeLinks ipType="Audio" onChange={() => {}} />);
  expect(view.getByLabelText("Spotify")).toBeTruthy();
  expect(view.getByLabelText("SoundCloud")).toBeTruthy();
  view.rerender(<IPTypeLinks ipType="Photography" onChange={() => {}} />);
  expect(view.container.textContent).toBe("");
});

test("a document type offers the upload", () => {
  const view = render(<IPTypeLinks ipType="Documents" onChange={() => {}} uploadDocument={async () => "ipfs://doc"} />);
  expect(view.getByText("Upload document")).toBeTruthy();
});

test("links are dropped when the type changes", () => {
  let fields: MetadataField[] = [];
  const onChange = (next: MetadataField[]) => { fields = next; };
  const view = render(<IPTypeLinks ipType="Audio" onChange={onChange} />);
  fireEvent.change(view.getByLabelText("Spotify"), { target: { value: "https://open.spotify.com/track/1" } });
  expect(fields).toEqual([{ traitType: "Spotify URL", value: "https://open.spotify.com/track/1" }]);
  view.rerender(<IPTypeLinks ipType="Video" onChange={onChange} />);
  expect(fields).toEqual([]);
});

test("a detail is reported once it has a value", () => {
  let fields: MetadataField[] = [];
  const view = render(<IPTypeDetails ipType="Audio" onChange={(next) => { fields = next; }} />);
  fireEvent.click(view.getByText("Artist"));
  expect(fields).toEqual([]);
  fireEvent.change(view.getByPlaceholderText("Value"), { target: { value: "Nina" } });
  expect(fields).toEqual([{ traitType: "Artist", value: "Nina" }]);
});

test("the combined fields report links and details as one list", () => {
  let fields: MetadataField[] = [];
  const onChange = (next: MetadataField[]) => { fields = next; };
  const view = render(<IPTypeFields ipType="Audio" onChange={onChange} />);
  fireEvent.change(view.getByLabelText("Spotify"), { target: { value: "https://open.spotify.com/track/1" } });
  fireEvent.click(view.getByText("Artist"));
  fireEvent.change(view.getByPlaceholderText("Value"), { target: { value: "Nina" } });
  expect(fields.map((field) => field.traitType)).toEqual(["Spotify URL", "Artist"]);
});

test("a repeated name keeps its first value", () => {
  expect(uniqueFields([{ traitType: "Artist", value: "Nina" }, { traitType: " artist ", value: "Ana" }, { traitType: "Mood", value: " " }])).toEqual([{ traitType: "Artist", value: "Nina" }]);
});
