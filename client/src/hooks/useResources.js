import { useCallback, useEffect, useState } from 'react';
import { deleteResource, listResources } from '../services/api.js';

function useResources(params) {
  const [resources, setResources] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    listResources(params)
      .then(({ data }) => {
        if (!active) return;
        setResources(data.data);
        setPage(data.page);
        setLimit(data.limit);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      })
      .catch((requestError) => {
        if (active) setError(requestError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [params, requestVersion]);

  const retry = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  const removeResource = useCallback(async (id) => {
    try {
      await deleteResource(id);
      setRequestVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError);
      throw requestError;
    }
  }, []);

  return {
    resources,
    page,
    limit,
    total,
    totalPages,
    loading,
    error,
    removeResource,
    retry,
  };
}

export default useResources;
