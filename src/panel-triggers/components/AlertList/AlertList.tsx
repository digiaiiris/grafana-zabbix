import React, { PureComponent } from 'react';
import { cx } from '@emotion/css';
import _ from 'lodash';
import { ProblemsPanelOptions } from '../../types';
import { AckProblemData } from '../AckModal';
import AlertCard from './AlertCard';
import { ProblemDTO, ZBXTag } from '../../../datasource/types';
import { DataSourceRef } from '@grafana/schema';
import { getPanelTexts, PanelTexts } from '../../localization';
import { getSeverityOptions, isInMaintenance, isTestAlert } from '../../utils';

const SORT_BY_PRIORITY = 'priority';
const SORT_BY_TIMESTAMP = 'lastchange';
const ALL_CATEGORIES = 'all';
const ALL_PRIORITIES = -1;

export interface AlertListProps {
  problems: ProblemDTO[];
  panelOptions: ProblemsPanelOptions;
  loading?: boolean;
  pageSize?: number;
  fontSize?: number;
  onProblemAck?: (problem: ProblemDTO, data: AckProblemData) => void;
  onTagClick?: (tag: ZBXTag, datasource: DataSourceRef, ctrlKey?: boolean, shiftKey?: boolean) => void;
  texts?: PanelTexts;
}

export interface AlertFilters {
  textFilter: string;
  priorityFilter: number;
  categoryFilter: string;
  hideAlertsInMaintenance: boolean;
  hideAlertsWithTestTag: boolean;
  sortOption: string;
}

interface AlertListState extends AlertFilters {
  page: number;
}

/** Iiris: apply the list layout filters and sorting. */
export function filterAlertProblems(problems: ProblemDTO[], filters: AlertFilters): ProblemDTO[] {
  const text = filters.textFilter.toLowerCase();
  const filtered = problems.filter(
    (problem) =>
      ((problem.comments || '').toLowerCase().includes(text) ||
        (problem.description || '').toLowerCase().includes(text)) &&
      (filters.priorityFilter === ALL_PRIORITIES || problem.severity === filters.priorityFilter.toString()) &&
      (filters.categoryFilter === ALL_CATEGORIES || problem.opdata === filters.categoryFilter) &&
      !(filters.hideAlertsInMaintenance && isInMaintenance(problem)) &&
      !(filters.hideAlertsWithTestTag && isTestAlert(problem))
  );
  return filters.sortOption === SORT_BY_PRIORITY
    ? _.orderBy(filtered, ['severity'], ['desc'])
    : _.orderBy(filtered, ['timestamp'], ['desc']);
}

export default class AlertList extends PureComponent<AlertListProps, AlertListState> {
  constructor(props: AlertListProps) {
    super(props);
    this.state = {
      page: 0,
      textFilter: '',
      priorityFilter: ALL_PRIORITIES,
      categoryFilter: ALL_CATEGORIES,
      hideAlertsInMaintenance: !!props.panelOptions.hideAlertsInMaintenanceByDefault,
      hideAlertsWithTestTag: !!props.panelOptions.hideAlertsWithTestTagByDefault,
      sortOption: props.panelOptions.sortProblems === SORT_BY_PRIORITY ? SORT_BY_PRIORITY : SORT_BY_TIMESTAMP,
    };
  }

  getFilteredProblems() {
    return filterAlertProblems(this.props.problems || [], this.state);
  }

  getCurrentProblems(page: number, filteredProblems: ProblemDTO[]) {
    const { pageSize } = this.props;
    const start = pageSize * page;
    const end = Math.min(pageSize * (page + 1), filteredProblems.length);
    return filteredProblems.slice(start, end);
  }

  handlePageChange = (newPage: number) => {
    this.setState({ page: newPage });
  };

  // Any filter change returns to the first page
  updateFilters = (filters: Partial<AlertFilters>) => {
    this.setState({ ...(filters as AlertFilters), page: 0 });
  };

  handleTagClick = (tag: ZBXTag, datasource: DataSourceRef, ctrlKey?: boolean, shiftKey?: boolean) => {
    if (this.props.onTagClick) {
      this.props.onTagClick(tag, datasource, ctrlKey, shiftKey);
    }
  };

  handleProblemAck = (problem: ProblemDTO, data: AckProblemData) => {
    return this.props.onProblemAck(problem, data);
  };

  renderFilters(texts: PanelTexts) {
    const problems = this.props.problems || [];
    const { hideAlertsInMaintenance, hideAlertsWithTestTag, sortOption } = this.state;
    const amountInMaintenance = problems.filter(isInMaintenance).length;
    const amountWithTestTag = problems.filter(isTestAlert).length;
    const severityOptions = [{ value: ALL_PRIORITIES, label: texts.selectPriority }, ...getSeverityOptions(texts)];
    const categoryOptions = [
      { value: ALL_CATEGORIES, label: texts.selectCategory },
      ..._.uniq(problems.map((p) => p.opdata).filter(Boolean)).map((opdata) => ({ value: opdata, label: opdata })),
    ];
    const sortOptions = [
      { value: SORT_BY_PRIORITY, label: `${texts.sortBy}: ${texts.priority}` },
      { value: SORT_BY_TIMESTAMP, label: `${texts.sortBy}: ${texts.startTime}` },
    ];

    return (
      <div className="triggers-panel-filters">
        <input
          type="text"
          onChange={(event) => this.updateFilters({ textFilter: event.target.value })}
          placeholder={texts.search}
        />
        <select onChange={(event) => this.updateFilters({ sortOption: event.target.value })} value={sortOption}>
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select onChange={(event) => this.updateFilters({ priorityFilter: parseInt(event.target.value, 10) })}>
          {severityOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select onChange={(event) => this.updateFilters({ categoryFilter: event.target.value })}>
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className={cx('checkbox-filter', { disabled: amountInMaintenance === 0 })}>
          <input
            type="checkbox"
            id="showMaintenance"
            checked={hideAlertsInMaintenance}
            onChange={() => this.updateFilters({ hideAlertsInMaintenance: !hideAlertsInMaintenance })}
            disabled={amountInMaintenance === 0}
          />
          <label htmlFor="showMaintenance">
            {`${texts.hideAlertsInMaintenance} ${amountInMaintenance}${texts.pieces}`}
          </label>
        </div>
        <div className={cx('checkbox-filter', { disabled: amountWithTestTag === 0 })}>
          <input
            type="checkbox"
            id="hideTestTags"
            checked={hideAlertsWithTestTag}
            onChange={() => this.updateFilters({ hideAlertsWithTestTag: !hideAlertsWithTestTag })}
            disabled={amountWithTestTag === 0}
          />
          <label htmlFor="hideTestTags">{`${texts.hideAlertsWithTestTag} ${amountWithTestTag}${texts.pieces}`}</label>
        </div>
      </div>
    );
  }

  render() {
    const { panelOptions } = this.props;
    const texts = this.props.texts ?? getPanelTexts();
    const filteredProblems = this.getFilteredProblems();
    // A refresh or filter can leave fewer pages than the current page index
    const lastPage = Math.max(Math.ceil(filteredProblems.length / this.props.pageSize) - 1, 0);
    const page = Math.min(this.state.page, lastPage);
    const currentProblems = this.getCurrentProblems(page, filteredProblems);
    let fontSize = parseInt(panelOptions.fontSize.slice(0, panelOptions.fontSize.length - 1), 10);
    fontSize = fontSize && fontSize !== 100 ? fontSize : null;
    const alertListClass = cx('alert-rule-list', { [`font-size--${fontSize}`]: !!fontSize });

    return (
      <div className="triggers-panel-container" key="alertListContainer">
        {!panelOptions.hideAlertFilters && this.renderFilters(texts)}
        <section className="card-section card-list-layout-list">
          <ol className={alertListClass}>
            {currentProblems.map((problem, index) => (
              <AlertCard
                key={`${problem.triggerid}-${problem.eventid}-${
                  (problem.datasource as DataSourceRef)?.uid || problem.datasource
                }-${index}`}
                problem={problem}
                panelOptions={panelOptions}
                onTagClick={this.handleTagClick}
                onProblemAck={this.handleProblemAck}
                texts={texts}
              />
            ))}
          </ol>
        </section>
        {currentProblems.length === 0 && <div className="no-data-container">{texts.noActiveAlerts}</div>}

        <div className="triggers-panel-footer" key="alertListFooter">
          <PaginationControl
            itemsLength={filteredProblems.length}
            pageSize={this.props.pageSize}
            pageIndex={page}
            onPageChange={this.handlePageChange}
          />
        </div>
      </div>
    );
  }
}

interface PaginationControlProps {
  itemsLength: number;
  pageIndex: number;
  pageSize: number;
  onPageChange: (index: number) => void;
}

class PaginationControl extends PureComponent<PaginationControlProps> {
  handlePageChange = (index: number) => () => {
    this.props.onPageChange(index);
  };

  render() {
    const { itemsLength, pageIndex, pageSize } = this.props;
    const pageCount = Math.ceil(itemsLength / pageSize);
    if (pageCount === 1) {
      return <ul></ul>;
    }

    const startPage = Math.max(pageIndex - 3, 0);
    const endPage = Math.min(pageCount, startPage + 9);

    const pageLinks = [];
    for (let i = startPage; i < endPage; i++) {
      const pageLinkClass = cx('triggers-panel-page-link', 'pointer', { active: i === pageIndex });
      const value = i + 1;
      const pageLinkElem = (
        <li key={value.toString()}>
          <a className={pageLinkClass} onClick={this.handlePageChange(i)}>
            {value}
          </a>
        </li>
      );
      pageLinks.push(pageLinkElem);
    }

    return <ul>{pageLinks}</ul>;
  }
}
