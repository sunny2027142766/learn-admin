import {onMounted, ref, type Ref, UnwrapRef, reactive} from "vue";
import axios, {AxiosRequestConfig, type AxiosError} from "axios";
import {ElMessage, ElMessageBox} from "element-plus";

axios.defaults.baseURL = '/api';

export interface OtherParams<R> {
  auto?: boolean;
  headers?: {};
  onSuccess?: (data: any) => R;
  onError?: (error: AxiosError) => void;
}

export interface BaseParams {
  [key: string]:
    | string
    | string[]
    | number
    | number[]
    | boolean
    | BaseParams[]
    | any;
}

export const defultOtherParams = {
  auto: true,
};

export interface RequestState {
  loading: boolean;
  result: any;
  oldParams: any;
}

export interface PostState {
  loading: boolean;
  result: any;
}

/**
 * get请求Hook
 * @param url 请求的url
 * @param defResult
 * @param params 请求参数
 * @param otherParams 其他参数
 * @P 请求参数类型
 * @R 返回结果类型
 */
export const useGet = <P extends BaseParams, R>(
  url: string,
  defResult: R,
  params: P,
  otherParams?: OtherParams<R>
): [RequestState, (params: P, newUrl?: string) => void] => {
  // 获取参数
  const {auto, headers, onSuccess, onError} = {
    ...defultOtherParams,
    ...otherParams,
  };

  // 定义响应式数据
  const state = reactive({
    loading: false,
    result: defResult,
    oldParams: params,
  });

  /**
   * 发送请求
   * @param params 请求参数
   * @param newUrl 新的请求url
   */
  const send = (params: P, newUrl?: string) => {
    state.loading = true;
    axios
      .get(newUrl || url, {params, headers})
      .then(({data}) => {
        if (data.code !== 200) {
          state.result = ref(defResult).value;
        } else {
          if (onSuccess != null) {
            const newResult = onSuccess(data);
            state.result = ref(newResult).value;
          } else {
            state.result = ref(data).value;
          }
        }
      })
      .catch((error) => {
        if (onError) {
          const axiosError = error as AxiosError<unknown, any>;
          onError(axiosError);
        }
        state.result = ref(defResult).value;
      })
      .finally(() => {
        state.loading = false;
        state.oldParams = ref(params).value;
      });
  };

  onMounted(() => {
    if (auto) {
      send(params);
    }
  });

  return [state, send];
};

/**
 * POST请求Hook
 * @param url 请求的url
 * @param defResult 默认的结果，用于请求结果未返回之前初始化数据
 * @param body 请求体参数
 * @param otherParams 其他参数
 * @P 请求参数类型
 * @R 返回结果类型
 */
export const usePost = <P extends BaseParams, R>(
  url: string,
  defResult: R,
  body: P,
  otherParams: OtherParams<R>
): [PostState, (body?: P) => void] => {
  // 获取参数
  const {auto, headers, onSuccess, onError} = {
    ...defultOtherParams,
    ...otherParams,
  };

  // 定义响应式数据
  const state = reactive({
    loading: false,
    result: defResult,
  });

  /**
   * 发送POST请求
   * @param body 请求体参数
   */
  const send = async (body?: P) => {
    try {
      state.loading = true;
      const {data} = await axios.post(url, body, {headers});
      if (onSuccess != null) {
        const newResult = onSuccess(data);
        state.result = ref(newResult).value;
      } else {
        state.result = ref(data).value;
      }
    } catch (error: unknown) {
      if (onError) {
        const axiosError = error as AxiosError<unknown, any>;
        onError(axiosError);
      }
      state.result = ref(defResult).value;
    } finally {
      state.loading = false;
    }
  };

  onMounted(() => {
    if (auto) {
      send(body);
    }
  });

  return [state, send];
};

/**
 * PUT请求Hook
 * @param url 请求的url
 * @param defResult 默认的结果，用于请求结果未返回之前初始化数据
 * @param body 请求体参数
 * @param otherParams 其他参数
 * @P 请求参数类型
 * @R 返回结果类型
 */
export const usePut = <P, R>(
  url: string,
  defResult: R,
  body: P,
  otherParams: OtherParams<R>
): [Ref<Boolean>, Ref<UnwrapRef<R>>, (body?: P) => void] => {
  // 获取参数
  const {auto, headers, onSuccess, onError} = {
    ...defultOtherParams,
    ...otherParams,
  };

  // 定义响应式数据
  const loading = ref(false);
  const result = ref(defResult);

  /**
   * 发送PUT请求
   * @param body 请求体参数
   */
  const send = async (body?: P) => {
    try {
      loading.value = true;
      const {data} = await axios.put(url, body, {headers});
      if (onSuccess != null) {
        const newResult = onSuccess(data);
        result.value = ref(newResult).value;
      } else {
        result.value = ref(data).value;
      }
    } catch (error: unknown) {
      if (onError) {
        const axiosError = error as AxiosError<unknown, any>;
        onError(axiosError);
      }
      result.value = ref(defResult).value;
    } finally {
      loading.value = false;
    }
  };

  onMounted(() => {
    if (auto) {
      send(body);
    }
  });

  return [loading, result as Ref<UnwrapRef<R>>, send];
};

/**
 * DELETE请求Hook
 */
export const useDelete = <R>(
  onSuccess: (data: R) => void,
  onError: (error: any) => void
): [Ref<Boolean>, (config: AxiosRequestConfig) => void] => {
  // 定义响应式数据
  const loading = ref(false);

  /**
   * 发送请求
   * @param config axios配置项
   */
  const send = (config: AxiosRequestConfig) => {
    loading.value = true;
    axios(config)
      .then(({data}) => {
        onSuccess(data);
      })
      .catch((error) => onError(error))
      .finally(() => (loading.value = false));
  };

  const confirm = (config: AxiosRequestConfig) => {
    ElMessageBox.confirm("确认要删除所选行吗?", "提示", {
      confirmButtonText: "确认",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        send(config);
      })
      .catch(() => {
        ElMessage({
          type: "info",
          message: "点击了取消",
        });
      });
  };

  return [loading, confirm];
};
