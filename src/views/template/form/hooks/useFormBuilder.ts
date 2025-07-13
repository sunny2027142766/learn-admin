import { FunctionalComponent, h, reactive, ref } from "vue";
import { FormBuilder } from "../components";

export function useFormBuilder(props) {
  const formInstance = ref();
  const Component = (_, { slots }) =>
    h(FormBuilder, { ...reactive(props), ref: formInstance }, slots);

  return {
    FormBuilder: Component,
    validate() {
      return formInstance.value?.validate();
    }
  };
}
