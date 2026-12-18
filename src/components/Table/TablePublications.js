import React, { useState } from 'react'
import { Table, Button, Badge } from 'reactstrap'
import {
  useFilters,
  useGlobalFilter,
  usePagination,
  useTable,
  useSortBy,
} from 'react-table'
import { GlobalFilter } from 'components/Filters/GlobalFilter'
import PropTypes from 'prop-types'

// styles
import 'styles/custom_gscwd/components/table.scss'
import { useTableMemory, useRememberTable } from 'hooks/useTableMemory'

const TablePublications = props => {
  const { columns, data, collapsibleFilters } = props
  // collapsibleFilters: column filters hidden until the Filters button is clicked
  const [showFilters, setShowFilters] = useState(!collapsibleFilters)

  const tableMemory = useTableMemory('TablePublications')
  const tableInstance = useTable(
    {
      columns,
      data,
      initialState: tableMemory.initialState({
        pageIndex: 0,
        hiddenColumns: ['vppId'],
      }),
      ...tableMemory.options,
    },
    useFilters,
    useGlobalFilter,
    useSortBy,
    usePagination
  )
  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    prepareRow,
    page,
    canPreviousPage,
    canNextPage,
    pageOptions,
    nextPage,
    previousPage,
    setPageSize,
    state,
    setGlobalFilter,
    preGlobalFilteredRows,
  } = tableInstance
  useRememberTable(tableMemory, tableInstance)

  const { globalFilter, pageIndex, pageSize } = state

  return (
    <>
      <div className="top-left-filter-container d-flex align-items-center gap-2">
        <GlobalFilter
          preGlobalFilteredRows={preGlobalFilteredRows}
          globalFilter={globalFilter}
          setGlobalFilter={setGlobalFilter}
        />
        {collapsibleFilters ? (
          <Button
            color="light"
            className="text-nowrap"
            onClick={() => setShowFilters(!showFilters)}
          >
            <i className="bx bx-filter-alt me-1"></i>
            {showFilters ? 'Hide filters' : 'Filters'}
            {state.filters.length ? (
              <Badge color="primary" pill className="ms-1">
                {state.filters.length}
              </Badge>
            ) : null}
          </Button>
        ) : null}
      </div>

      <div
        className={
          showFilters ? 'column-filters-v2 d-flex' : 'column-filters-v2 d-none'
        }
      >
        {headerGroups.map(headerGroup =>
          headerGroup.headers.map((column, i) =>
            column.Filter ? (
              <div
                className={'mt-2 sm:mt-0 column-filter-container filter-' + i}
                key={i}
              >
                {column.render('Filter')}
              </div>
            ) : null
          )
        )}
      </div>

      <Table
        {...getTableProps()}
        className="table mb-0 wd-table"
        hover
        // responsive
      >
        <thead className="thead-light">
          {headerGroups.map((headerGroup, hGi) => (
            <tr {...headerGroup.getHeaderGroupProps()} key={hGi}>
              {headerGroup.headers.map((column, hi) => (
                <th
                  {...column.getHeaderProps(column.getSortByToggleProps())}
                  key={hi}
                  className={'th_' + column.getHeaderProps('Header').key}
                >
                  {column.render('Header')}
                  {/* Sort */}
                  <span>
                    {column.isSorted ? (
                      column.isSortedDesc ? (
                        <i className="bx bx-up-arrow pl-1"></i>
                      ) : (
                        <i className="bx bx-down-arrow pl-1"></i>
                      )
                    ) : (
                      ''
                    )}
                  </span>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody {...getTableBodyProps()}>
          {page.map((row, ri) => {
            prepareRow(row)
            return (
              <tr {...row.getRowProps()} key={ri}>
                {row.cells.map((cell, ci) => {
                  return (
                    <td {...cell.getCellProps()} key={ci}>
                      {cell.render('Cell')}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </Table>

      <div className="table-footer">
        <div className="left-footer-container"></div>
        <div className="wd-pagination pagination justify-content-end">
          {/* Next and Previous button */}
          <div className="next-prev-btn-container">
            <button
              className="page-link"
              onClick={() => previousPage()}
              disabled={!canPreviousPage}
            >
              {'Previous'}
            </button>{' '}
            <button
              className="page-link"
              onClick={() => nextPage()}
              disabled={!canNextPage}
            >
              {'Next'}
            </button>{' '}
          </div>

          {/* Page number */}
          <div className="pagenumber-container">
            Page{' '}
            <strong>
              {pageIndex + 1} of {pageOptions.length}
            </strong>{' '}
          </div>

          {/* Dropdown page size */}
          <select
            value={pageSize}
            onChange={e => {
              setPageSize(Number(e.target.value))
            }}
            className="form-control wd-filter-pagesize"
          >
            {[10, 20, 30, 40, 50].map((pageSize, i) => (
              <option key={i} value={pageSize}>
                Show {pageSize}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  )
}

TablePublications.propTypes = {
  collapsibleFilters: PropTypes.bool,
  columns: PropTypes.array,
  data: PropTypes.array,
}

export default TablePublications
