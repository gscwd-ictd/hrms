import React from 'react'
import { Table, Button } from 'reactstrap'
import {
  useFilters,
  useGlobalFilter,
  useTable,
  usePagination,
  useSortBy,
} from 'react-table'
import { GlobalFilter } from 'components/Filters/GlobalFilter'
import PropTypes from 'prop-types'

// styles
import 'styles/custom_gscwd/components/table.scss'
import { useTableMemory, useRememberTable } from 'hooks/useTableMemory'

const TableOccupationalGroup = props => {
  const {
    columns,
    data,
    handleDeleteRows,
    disableDeleteBtn,
    hideDeleteBtn,
    rowClassName,
  } = props

  const tableMemory = useTableMemory('TableOccupationalGroup')
  const tableInstance = useTable(
    {
      columns,
      data,
      initialState: tableMemory.initialState({
        pageIndex: 0,
        hiddenColumns: ['positionId'],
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
      <div className="flex-container filters-wrapper">
        <GlobalFilter
          preGlobalFilteredRows={preGlobalFilteredRows}
          globalFilter={globalFilter}
          setGlobalFilter={setGlobalFilter}
        />
      </div>
      <Table
        {...getTableProps()}
        className="table mb-0 wd-table"
        hover
        responsive
      >
        <thead className="thead-light">
          {headerGroups.map((headerGroup, hGi) => (
            <tr {...headerGroup.getHeaderGroupProps()} key={hGi}>
              {headerGroup.headers.map((column, hi) => (
                <th
                  {...column.getHeaderProps(column.getSortByToggleProps())}
                  key={hi}
                  className={'th_' + column.getHeaderProps('Header').key}
                  style={{ textAlign: column.align ? 'center' : 'left' }}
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
              <tr
                {...row.getRowProps()}
                key={ri}
                className={
                  rowClassName ? rowClassName(row.original) : undefined
                }
              >
                {row.cells.map((cell, ci) => {
                  return (
                    <td {...cell.getCellProps()} key={ci}>
                      <div
                        style={
                          cell.column.align
                            ? {
                                width: 'fit-content',
                                margin: 'auto',
                              }
                            : {}
                        }
                      >
                        {cell.render('Cell')}
                      </div>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </Table>
      <div className="table-footer">
        <div className="left-footer-container">
          <Button
            className={
              hideDeleteBtn
                ? 'btn btn-danger hide-tbl-delete-btn'
                : 'btn btn-danger'
            }
            onClick={() => handleDeleteRows()}
            disabled={disableDeleteBtn ? true : false}
          >
            <i className="fas fa-trash-alt"></i>
          </Button>
        </div>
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

TableOccupationalGroup.propTypes = {
  columns: PropTypes.array,
  data: PropTypes.array,
  handleDeleteRows: PropTypes.func,
  disableDeleteBtn: PropTypes.bool,
  hideDeleteBtn: PropTypes.bool,
  /** optional class of a row, from its data (e.g. highlight) */
  rowClassName: PropTypes.func,
}

export default TableOccupationalGroup
