import { reactive, ref, watch } from "vue";
import { useGet } from "..";
import { BaseParams, OtherParams, RequestState } from "./useRequest";

export interface Pagination {
  currentPage: number;
  pageSize: number;
  total: number;
}

export const usePageByGet = <P extends BaseParams>(
  url: string,
  params: P,
  defResult: any,
  otherParams: OtherParams<any>
): [
  RequestState,
  Pagination,
  {
    selectRow: any;
    onChange: (rows: any) => void;
  },
  (currentPage: number) => void,
  (pageSize: number) => void,
  (param?: P) => void
] => {
  const [state, send] = useGet(url, defResult, params, otherParams);

  const selectRow = ref<any>([]);

  const selectRowsChange = (rows: any) => {
    selectRow.value = rows;
  };

  const rowSelection = reactive({
    selectRow,
    onChange: selectRowsChange,
  });

  const pagination = reactive({
    currentPage: params.pageNum,
    pageSize: params.pageSize,
    total: 0,
  });

  const currentChange = (currentPage: number) => {
    const params = { ...state.oldParams, pageNum: currentPage };
    // 更新分页数据
    pagination.currentPage = currentPage;
    send(params, url);
  };

  const sizeChange = (pageSize: number) => {
    const params = { ...state.oldParams, pageSize: pageSize };
    // 更新分页数据
    pagination.pageSize = pageSize;
    send(params, url);
  };

  const newQuery = (param?: P) => {
    const params = { ...state.oldParams, ...param };
    pagination.currentPage = 1;
    send(params, url);
  };

  watch(
    () => state.result,
    (result: any) => {
      pagination.total = result.total || 0;
      rowSelection.selectRow = [];
    }
  );

  return [state, pagination, rowSelection, currentChange, sizeChange, newQuery];
};
